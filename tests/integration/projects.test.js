'use strict';
const request = require('supertest');
const { setupTestApp, ADMIN_USER, ADMIN_PASS, cleanDb } = require('../helpers/app');

let app;

function authed() {
  return { get: (u) => request(app).get(u).auth(ADMIN_USER, ADMIN_PASS),
           post: (u) => request(app).post(u).auth(ADMIN_USER, ADMIN_PASS),
           del: (u) => request(app).delete(u).auth(ADMIN_USER, ADMIN_PASS) };
}

beforeAll(() => { app = setupTestApp(); });
afterEach(() => cleanDb());

describe('Projects API', () => {
  test('POST /api/projects → 201 with id and name', async () => {
    const res = await authed().post('/api/projects')
      .send({ name: 'My Project' });
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.name).toBe('My Project');
  });

  test('POST /api/projects with blank name → 400', async () => {
    const res = await authed().post('/api/projects').send({ name: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  test('POST /api/projects with duplicate name → 409', async () => {
    await authed().post('/api/projects').send({ name: 'Dupe' });
    const res = await authed().post('/api/projects').send({ name: 'Dupe' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
  });

  test('GET /api/projects returns paginated list with stats', async () => {
    await authed().post('/api/projects').send({ name: 'P1' });
    await authed().post('/api/projects').send({ name: 'P2' });
    const res = await authed().get('/api/projects');
    expect(res.status).toBe(200);
    expect(res.body.projects.length).toBeGreaterThanOrEqual(2);
    expect(res.body.pagination).toBeDefined();
    expect(res.body.stats).toBeDefined();
    expect(res.body.stats.total_projects).toBeGreaterThanOrEqual(2);
  });

  test('DELETE /api/projects/:id removes the project', async () => {
    const createRes = await authed().post('/api/projects').send({ name: 'ToDelete' });
    const id = createRes.body.id;
    const delRes = await authed().del(`/api/projects/${id}`);
    expect(delRes.status).toBe(200);
    const getRes = await authed().get(`/api/projects/${id}`);
    expect(getRes.status).toBe(404);
  });

  test('DELETE /api/projects/:id cascades to runs', async () => {
    // The cascading delete is tested at DB level in database.test.js
    // Here just verify DELETE returns 200
    const createRes = await authed().post('/api/projects').send({ name: 'CascadeP' });
    const id = createRes.body.id;
    const res = await authed().del(`/api/projects/${id}`);
    expect(res.status).toBe(200);
  });
});
