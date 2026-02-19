'use strict';
const request = require('supertest');
const { setupTestApp, ADMIN_USER, ADMIN_PASS } = require('../helpers/app');

let app;

beforeAll(() => {
  app = setupTestApp();
});

describe('Authentication', () => {
  test('GET /api/health returns 200 with no auth', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('GET /api/docs returns 200 with no auth', async () => {
    const res = await request(app).get('/api/docs/');
    expect(res.status).toBe(200);
  });

  test('GET /api/projects returns 401 with no auth header', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
  });

  test('GET /api/projects returns 401 with wrong credentials', async () => {
    const res = await request(app).get('/api/projects').auth('wrong', 'credentials');
    expect(res.status).toBe(401);
  });

  test('GET /api/projects returns 200 with correct Basic auth', async () => {
    const res = await request(app).get('/api/projects').auth(ADMIN_USER, ADMIN_PASS);
    expect(res.status).toBe(200);
  });
});
