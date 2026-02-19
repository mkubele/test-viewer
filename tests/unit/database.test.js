'use strict';

let db, initialize;

beforeAll(() => {
  process.env.DB_PATH = ':memory:';
  jest.resetModules();
  const mod = require('../../src/db/database');
  db = mod.db;
  initialize = mod.initialize;
  initialize();
});

describe('database initialize()', () => {
  test('creates projects table', () => {
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='projects'").get();
    expect(row).toBeTruthy();
  });

  test('creates test_runs table', () => {
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='test_runs'").get();
    expect(row).toBeTruthy();
  });

  test('creates test_suites table', () => {
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='test_suites'").get();
    expect(row).toBeTruthy();
  });

  test('creates test_cases table', () => {
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='test_cases'").get();
    expect(row).toBeTruthy();
  });

  test('creates idx_test_runs_project_id index', () => {
    const row = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_test_runs_project_id'").get();
    expect(row).toBeTruthy();
  });

  test('is idempotent - calling initialize() twice does not throw', () => {
    expect(() => initialize()).not.toThrow();
  });

  test('cascading delete: deleting project removes all runs/suites/cases', () => {
    const proj = db.prepare("INSERT INTO projects (name) VALUES ('P1')").run();
    const run = db.prepare("INSERT INTO test_runs (project_id, total) VALUES (?, 1)").run(proj.lastInsertRowid);
    const suite = db.prepare("INSERT INTO test_suites (run_id, name) VALUES (?, 'S')").run(run.lastInsertRowid);
    db.prepare("INSERT INTO test_cases (suite_id, name, status) VALUES (?, 'T', 'passed')").run(suite.lastInsertRowid);

    db.prepare("DELETE FROM projects WHERE id = ?").run(proj.lastInsertRowid);

    expect(db.prepare("SELECT COUNT(*) as c FROM test_runs WHERE project_id = ?").get(proj.lastInsertRowid).c).toBe(0);
    expect(db.prepare("SELECT COUNT(*) as c FROM test_suites WHERE run_id = ?").get(run.lastInsertRowid).c).toBe(0);
    expect(db.prepare("SELECT COUNT(*) as c FROM test_cases WHERE suite_id = ?").get(suite.lastInsertRowid).c).toBe(0);
  });

  test('cascading delete: deleting run removes suites and cases', () => {
    const proj = db.prepare("INSERT INTO projects (name) VALUES ('P2')").run();
    const run = db.prepare("INSERT INTO test_runs (project_id, total) VALUES (?, 1)").run(proj.lastInsertRowid);
    const suite = db.prepare("INSERT INTO test_suites (run_id, name) VALUES (?, 'S')").run(run.lastInsertRowid);
    db.prepare("INSERT INTO test_cases (suite_id, name, status) VALUES (?, 'T', 'passed')").run(suite.lastInsertRowid);

    db.prepare("DELETE FROM test_runs WHERE id = ?").run(run.lastInsertRowid);

    expect(db.prepare("SELECT COUNT(*) as c FROM test_suites WHERE run_id = ?").get(run.lastInsertRowid).c).toBe(0);
    expect(db.prepare("SELECT COUNT(*) as c FROM test_cases WHERE suite_id = ?").get(suite.lastInsertRowid).c).toBe(0);
  });
});
