'use strict';
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'secret';

function cleanDb() {
  const { db } = require('../../src/db/database');
  db.exec('DELETE FROM test_cases; DELETE FROM test_suites; DELETE FROM test_runs; DELETE FROM projects;');
}

function setupTestApp() {
  process.env.DB_PATH = ':memory:';
  process.env.PORT = '0';
  process.env.ADMIN_USER = ADMIN_USER;
  process.env.ADMIN_PASS = ADMIN_PASS;
  jest.resetModules();
  const { initialize } = require('../../src/db/database');
  initialize();
  return require('../../src/index.js');
}

module.exports = { ADMIN_USER, ADMIN_PASS, cleanDb, setupTestApp };
