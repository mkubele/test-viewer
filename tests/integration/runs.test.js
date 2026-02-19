'use strict';
const request = require('supertest');
const { setupTestApp, ADMIN_USER, ADMIN_PASS, cleanDb } = require('../helpers/app');
const { buildMixedResultsZip, buildAllureZip } = require('../helpers/allureFixtures');

let app;
let projectId;

function authed() {
  return {
    get: (u) => request(app).get(u).auth(ADMIN_USER, ADMIN_PASS),
    post: (u) => request(app).post(u).auth(ADMIN_USER, ADMIN_PASS),
    del: (u) => request(app).delete(u).auth(ADMIN_USER, ADMIN_PASS),
  };
}

async function uploadZip(zip, filename = 'results.zip') {
  return authed()
    .post(`/api/projects/${projectId}/runs`)
    .attach('files', zip, { filename, contentType: 'application/zip' });
}

beforeAll(() => { app = setupTestApp(); });

beforeEach(async () => {
  const res = await authed().post('/api/projects').send({ name: `RunsTestProject-${Date.now()}` });
  projectId = res.body.id;
});

afterEach(() => cleanDb());

describe('Runs API', () => {
  describe('upload & run details', () => {
    test('Upload valid ZIP → 201, totals correct (broken→error in errors not failed)', async () => {
      const res = await uploadZip(buildMixedResultsZip());
      expect(res.status).toBe(201);
      expect(res.body.total).toBe(4);
      expect(res.body.passed).toBe(2);
      expect(res.body.failed).toBe(0);   // broken is NOT counted as failed
      expect(res.body.errors).toBe(1);   // broken IS counted as error
      expect(res.body.skipped).toBe(1);
    });

    test('Upload creates suites and test_cases in DB', async () => {
      const { body: run } = await uploadZip(buildMixedResultsZip());
      const res = await authed().get(`/api/projects/${projectId}/runs/${run.id}`);
      expect(res.status).toBe(200);
      expect(res.body.suites.length).toBeGreaterThanOrEqual(1);
      expect(res.body.suites.flatMap(s => s.testCases).length).toBe(4);
    });

    test('GET run response omits steps content but includes has_steps flag', async () => {
      const zip = buildAllureZip([{
        name: 'StepTest', status: 'passed', suite: 'S',
        steps: [{ name: 'step1', status: 'passed', attachments: [], steps: [] }],
      }]);
      const { body: run } = await uploadZip(zip);
      const res = await authed().get(`/api/projects/${projectId}/runs/${run.id}`);
      const tc = res.body.suites[0].testCases[0];
      expect(tc.steps).toBeUndefined();
      expect(tc.has_steps).toBe(1);
    });

    test('GET /cases/:caseId/steps returns parsed steps JSON', async () => {
      const zip = buildAllureZip([{
        name: 'StepTest2', status: 'passed', suite: 'S',
        steps: [{ name: 'my step', status: 'passed', attachments: [], steps: [] }],
      }]);
      const { body: run } = await uploadZip(zip);
      const runRes = await authed().get(`/api/projects/${projectId}/runs/${run.id}`);
      const caseId = runRes.body.suites[0].testCases[0].id;

      const res = await authed().get(`/api/projects/${projectId}/runs/${run.id}/cases/${caseId}/steps`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0].name).toBe('my step');
    });
  });

  describe('test history', () => {
    test('GET /tests groups by history_id; failed_count includes both failed and error statuses', async () => {
      // Upload same test twice: once passed, once broken (→error)
      const zip1 = buildAllureZip([{ name: 'T', status: 'passed', suite: 'S', historyId: 'hid1', fullName: 'pkg.T' }]);
      const zip2 = buildAllureZip([{ name: 'T', status: 'broken', suite: 'S', historyId: 'hid1', fullName: 'pkg.T' }]);
      await uploadZip(zip1, 'r1.zip');
      await uploadZip(zip2, 'r2.zip');

      const res = await authed().get(`/api/projects/${projectId}/tests`);
      expect(res.status).toBe(200);
      expect(res.body.tests.length).toBe(1);           // grouped by history_id
      expect(res.body.tests[0].run_count).toBe(2);
      expect(res.body.tests[0].failed_count).toBe(1);  // error counts as failed
    });

    test('GET /tests/trend matches by COALESCE(history_id, full_name, name)', async () => {
      const zip1 = buildAllureZip([{ name: 'T', status: 'passed', suite: 'S', historyId: 'tid1', fullName: 'pkg.T' }]);
      const zip2 = buildAllureZip([{ name: 'T', status: 'failed', suite: 'S', historyId: 'tid1', fullName: 'pkg.T' }]);
      await uploadZip(zip1, 'r1.zip');
      await uploadZip(zip2, 'r2.zip');

      const res = await authed().get(`/api/projects/${projectId}/tests/trend?name=tid1`);
      expect(res.status).toBe(200);
      expect(res.body.length).toBe(2);
      expect(res.body[0].status).toBe('passed');
      expect(res.body[1].status).toBe('failed');
    });
  });
});
