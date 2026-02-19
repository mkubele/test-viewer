const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || './data/results.db';
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initialize() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS test_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      run_name TEXT,
      branch TEXT,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      total INTEGER DEFAULT 0,
      passed INTEGER DEFAULT 0,
      failed INTEGER DEFAULT 0,
      skipped INTEGER DEFAULT 0,
      errors INTEGER DEFAULT 0,
      duration REAL DEFAULT 0,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS test_suites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      tests INTEGER DEFAULT 0,
      failures INTEGER DEFAULT 0,
      errors INTEGER DEFAULT 0,
      skipped INTEGER DEFAULT 0,
      time REAL DEFAULT 0,
      FOREIGN KEY (run_id) REFERENCES test_runs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS test_cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      suite_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      classname TEXT,
      time REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'passed',
      message TEXT,
      stack_trace TEXT,
      full_name TEXT,
      history_id TEXT,
      steps TEXT,
      parameters TEXT,
      FOREIGN KEY (suite_id) REFERENCES test_suites(id) ON DELETE CASCADE
    );
  `);

  const migrations = [
    'ALTER TABLE test_cases ADD COLUMN full_name TEXT',
    'ALTER TABLE test_cases ADD COLUMN history_id TEXT',
    'ALTER TABLE test_cases ADD COLUMN steps TEXT',
    'ALTER TABLE test_cases ADD COLUMN parameters TEXT',
    'CREATE INDEX IF NOT EXISTS idx_test_runs_project_id ON test_runs(project_id, uploaded_at)',
    'CREATE INDEX IF NOT EXISTS idx_test_suites_run_id ON test_suites(run_id)',
    'CREATE INDEX IF NOT EXISTS idx_test_cases_suite_id ON test_cases(suite_id)',
    'CREATE INDEX IF NOT EXISTS idx_test_cases_full_name ON test_cases(full_name)',
  ];
  for (const sql of migrations) {
    try { db.exec(sql); } catch(e) { /* already exists */ }
  }
}

module.exports = { db, initialize };
