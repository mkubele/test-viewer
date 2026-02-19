const express = require('express');
const multer = require('multer');
const { db } = require('../db/database');
const { parseAllureZip } = require('../utils/allureParser');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.originalname.endsWith('.zip') || file.mimetype === 'application/zip') {
      cb(null, true);
    } else {
      cb(new Error('Only ZIP files (Allure results) are allowed'), false);
    }
  }
});

/**
 * @openapi
 * /api/projects:
 *   get:
 *     summary: List all projects
 *     tags: [Projects]
 *     responses:
 *       200:
 *         description: List of projects with latest run stats
 */
router.get('/', (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 12));
  const offset = (page - 1) * limit;

  const total = db.prepare('SELECT COUNT(*) as count FROM projects').get().count;

  const projects = db.prepare(`
    SELECT p.*,
      (SELECT COUNT(*) FROM test_runs WHERE project_id = p.id) as run_count,
      (SELECT total FROM test_runs WHERE project_id = p.id ORDER BY uploaded_at DESC LIMIT 1) as latest_total,
      (SELECT passed FROM test_runs WHERE project_id = p.id ORDER BY uploaded_at DESC LIMIT 1) as latest_passed,
      (SELECT failed FROM test_runs WHERE project_id = p.id ORDER BY uploaded_at DESC LIMIT 1) as latest_failed,
      (SELECT skipped FROM test_runs WHERE project_id = p.id ORDER BY uploaded_at DESC LIMIT 1) as latest_skipped,
      (SELECT errors FROM test_runs WHERE project_id = p.id ORDER BY uploaded_at DESC LIMIT 1) as latest_errors,
      (SELECT uploaded_at FROM test_runs WHERE project_id = p.id ORDER BY uploaded_at DESC LIMIT 1) as latest_run_at
    FROM projects p
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset);

  const stats = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM test_runs) as total_runs,
      AVG(CAST(t.passed AS FLOAT) / NULLIF(t.total, 0) * 100) as avg_pass_rate
    FROM test_runs t
    WHERE t.uploaded_at = (
      SELECT MAX(uploaded_at) FROM test_runs WHERE project_id = t.project_id
    )
  `).get();

  res.json({
    projects,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    stats: {
      total_projects: total,
      total_runs: stats.total_runs || 0,
      avg_pass_rate: stats.avg_pass_rate || 0,
    },
  });
});

/**
 * @openapi
 * /api/projects:
 *   post:
 *     summary: Create a new project
 *     tags: [Projects]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Project created
 *       400:
 *         description: Missing name
 *       409:
 *         description: Project name already exists
 */
router.post('/', (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Project name is required' });
  }
  try {
    const result = db.prepare('INSERT INTO projects (name, description) VALUES (?, ?)').run(name.trim(), description || null);
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(project);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'A project with this name already exists' });
    }
    throw err;
  }
});

/**
 * @openapi
 * /api/projects/{id}:
 *   get:
 *     summary: Get a project by ID
 *     tags: [Projects]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Project details
 *       404:
 *         description: Project not found
 */
router.get('/:id', (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json(project);
});

/**
 * @openapi
 * /api/projects/{id}:
 *   delete:
 *     summary: Delete a project
 *     tags: [Projects]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Project deleted
 *       404:
 *         description: Project not found
 */
router.delete('/:id', (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ message: 'Project deleted' });
});

/**
 * @openapi
 * /api/projects/{projectId}/tests:
 *   get:
 *     summary: List distinct tests in a project with stats
 *     tags: [Tests]
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of tests with aggregated stats
 *       404:
 *         description: Project not found
 */
router.get('/:projectId/tests', (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const search = req.query.search ? `%${req.query.search}%` : null;

  let query = `
    SELECT
      COALESCE(tc.history_id, COALESCE(tc.full_name, tc.name)) as group_key,
      COALESCE(tc.full_name, tc.name) as full_name,
      tc.name as test_name,
      COUNT(*) as run_count,
      SUM(CASE WHEN tc.status = 'passed' THEN 1 ELSE 0 END) as passed_count,
      SUM(CASE WHEN tc.status = 'failed' OR tc.status = 'error' THEN 1 ELSE 0 END) as failed_count,
      ROUND(AVG(tc.time), 3) as avg_duration,
      MAX(tr.uploaded_at) as last_seen,
      (SELECT tc2.parameters FROM test_cases tc2
       JOIN test_suites ts2 ON tc2.suite_id = ts2.id
       JOIN test_runs tr2 ON ts2.run_id = tr2.id
       WHERE COALESCE(tc2.history_id, COALESCE(tc2.full_name, tc2.name)) = COALESCE(tc.history_id, COALESCE(tc.full_name, tc.name)) AND tr2.project_id = ?
       ORDER BY tr2.uploaded_at DESC LIMIT 1) as latest_parameters,
      (SELECT tc2.status FROM test_cases tc2
       JOIN test_suites ts2 ON tc2.suite_id = ts2.id
       JOIN test_runs tr2 ON ts2.run_id = tr2.id
       WHERE COALESCE(tc2.history_id, COALESCE(tc2.full_name, tc2.name)) = COALESCE(tc.history_id, COALESCE(tc.full_name, tc.name)) AND tr2.project_id = ?
       ORDER BY tr2.uploaded_at DESC LIMIT 1) as latest_status
    FROM test_cases tc
    JOIN test_suites ts ON tc.suite_id = ts.id
    JOIN test_runs tr ON ts.run_id = tr.id
    WHERE tr.project_id = ?
  `;
  const params = [req.params.projectId, req.params.projectId, req.params.projectId];

  if (search) {
    query += ` AND (COALESCE(tc.full_name, tc.name) LIKE ? OR tc.name LIKE ?)`;
    params.push(search, search);
  }

  query += ` GROUP BY COALESCE(tc.history_id, COALESCE(tc.full_name, tc.name)) ORDER BY failed_count DESC, test_name ASC`;

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
  const offset = (page - 1) * limit;

  const total = db.prepare(`SELECT COUNT(*) as count FROM (${query})`).get(...params).count;
  const tests = db.prepare(query + ` LIMIT ? OFFSET ?`).all(...params, limit, offset);

  res.json({ tests, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

/**
 * @openapi
 * /api/projects/{projectId}/tests/trend:
 *   get:
 *     summary: Get trend data for a specific test across runs
 *     tags: [Tests]
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         description: The full_name of the test (URL encoded)
 *     responses:
 *       200:
 *         description: Array of test occurrences across runs
 *       400:
 *         description: Missing name parameter
 */
router.get('/:projectId/tests/trend', (req, res) => {
  const fullName = req.query.name;
  if (!fullName) {
    return res.status(400).json({ error: 'Query parameter "name" is required' });
  }

  const trend = db.prepare(`
    SELECT tc.status, tc.time, tc.message, tr.uploaded_at, tr.run_name, tr.id as run_id
    FROM test_cases tc
    JOIN test_suites ts ON tc.suite_id = ts.id
    JOIN test_runs tr ON ts.run_id = tr.id
    WHERE tr.project_id = ? AND COALESCE(tc.history_id, COALESCE(tc.full_name, tc.name)) = ?
    ORDER BY tr.uploaded_at ASC
    LIMIT 30
  `).all(req.params.projectId, fullName);

  res.json(trend);
});

/**
 * @openapi
 * /api/projects/{projectId}/runs:
 *   get:
 *     summary: List test runs for a project
 *     tags: [Runs]
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Paginated list of test runs
 *       404:
 *         description: Project not found
 */
router.get('/:projectId/runs', (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
  const offset = (page - 1) * limit;

  const total = db.prepare('SELECT COUNT(*) as count FROM test_runs WHERE project_id = ?').get(req.params.projectId).count;
  const runs = db.prepare('SELECT * FROM test_runs WHERE project_id = ? ORDER BY uploaded_at DESC LIMIT ? OFFSET ?').all(req.params.projectId, limit, offset);

  res.json({
    runs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

/**
 * @openapi
 * /api/projects/{projectId}/runs:
 *   post:
 *     summary: Upload a JUnit XML test report
 *     tags: [Runs]
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               run_name:
 *                 type: string
 *               branch:
 *                 type: string
 *     responses:
 *       201:
 *         description: Test run created
 *       400:
 *         description: Invalid XML or missing file
 *       404:
 *         description: Project not found
 */
router.post('/:projectId/runs', upload.array('files', 50), (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const files = req.files && req.files.length > 0 ? req.files : (req.file ? [req.file] : []);
  if (files.length === 0) {
    return res.status(400).json({ error: 'A ZIP file is required' });
  }

  const zipFile = files.find(f => f.originalname.endsWith('.zip'));
  if (!zipFile) {
    return res.status(400).json({ error: 'Only Allure ZIP files are supported' });
  }

  let parsed;
  try {
    parsed = parseAllureZip(zipFile.buffer);
  } catch (err) {
    return res.status(400).json({ error: `Invalid Allure ZIP: ${err.message}` });
  }

  const { suites } = parsed;
  const totals = parsed.totals;
  const runName = req.body.run_name || zipFile.originalname;
  const branch = req.body.branch || null;

  const insertRun = db.prepare(`
    INSERT INTO test_runs (project_id, run_name, branch, total, passed, failed, skipped, errors, duration)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSuite = db.prepare(`
    INSERT INTO test_suites (run_id, name, tests, failures, errors, skipped, time)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCase = db.prepare(`
    INSERT INTO test_cases (suite_id, name, classname, time, status, message, stack_trace, full_name, history_id, steps, parameters)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const transaction = db.transaction(() => {
    const runResult = insertRun.run(
      req.params.projectId, runName, branch,
      totals.total, totals.passed, totals.failed, totals.skipped, totals.errors, totals.duration
    );
    const runId = runResult.lastInsertRowid;

    for (const suite of suites) {
      const suiteResult = insertSuite.run(
        runId, suite.name, suite.tests, suite.failures, suite.errors, suite.skipped, suite.time
      );
      const suiteId = suiteResult.lastInsertRowid;

      for (const tc of suite.testCases) {
        insertCase.run(suiteId, tc.name, tc.classname, tc.time, tc.status, tc.message, tc.stackTrace, tc.fullName || null, tc.historyId || null, tc.steps || null, tc.parameters || null);
      }
    }

    return runId;
  });

  const runId = transaction();
  const run = db.prepare('SELECT * FROM test_runs WHERE id = ?').get(runId);
  res.status(201).json(run);
});

/**
 * @openapi
 * /api/projects/{projectId}/runs/{runId}:
 *   get:
 *     summary: Get a test run with suites and test cases
 *     tags: [Runs]
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: runId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Test run details with suites and cases
 *       404:
 *         description: Run not found
 */
router.get('/:projectId/runs/:runId', (req, res) => {
  const run = db.prepare('SELECT * FROM test_runs WHERE id = ? AND project_id = ?').get(req.params.runId, req.params.projectId);
  if (!run) {
    return res.status(404).json({ error: 'Test run not found' });
  }

  const suites = db.prepare('SELECT * FROM test_suites WHERE run_id = ?').all(run.id);
  const suiteMap = new Map(suites.map((s) => [s.id, { ...s, testCases: [] }]));

  const testCases = db.prepare(`
    SELECT tc.id, tc.suite_id, tc.name, tc.classname, tc.time, tc.status,
           tc.message, tc.stack_trace, tc.full_name, tc.history_id, tc.parameters,
           CASE WHEN tc.steps IS NOT NULL AND tc.steps != '[]' THEN 1 ELSE 0 END as has_steps
    FROM test_cases tc
    WHERE tc.suite_id IN (SELECT id FROM test_suites WHERE run_id = ?)
    ORDER BY CASE tc.status
               WHEN 'failed' THEN 0
               WHEN 'error'  THEN 1
               WHEN 'skipped' THEN 2
               WHEN 'passed' THEN 3
               ELSE 4
             END ASC, tc.name ASC
  `).all(run.id);

  for (const tc of testCases) {
    suiteMap.get(tc.suite_id)?.testCases.push(tc);
  }

  res.json({ ...run, suites: Array.from(suiteMap.values()) });
});

router.get('/:projectId/runs/:runId/cases/:caseId/steps', (req, res) => {
  const row = db.prepare(`
    SELECT tc.steps FROM test_cases tc
    JOIN test_suites ts ON tc.suite_id = ts.id
    WHERE tc.id = ? AND ts.run_id = ?
  `).get(req.params.caseId, req.params.runId);
  if (!row) return res.status(404).json({ error: 'Test case not found' });
  try {
    res.json(JSON.parse(row.steps || '[]'));
  } catch {
    res.json([]);
  }
});

/**
 * @openapi
 * /api/projects/{projectId}/runs/{runId}:
 *   delete:
 *     summary: Delete a test run
 *     tags: [Runs]
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: runId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Test run deleted
 *       404:
 *         description: Run not found
 */
router.delete('/:projectId/runs/:runId', (req, res) => {
  const run = db.prepare('SELECT * FROM test_runs WHERE id = ? AND project_id = ?').get(req.params.runId, req.params.projectId);
  if (!run) {
    return res.status(404).json({ error: 'Test run not found' });
  }
  db.prepare('DELETE FROM test_runs WHERE id = ?').run(req.params.runId);
  res.json({ message: 'Test run deleted' });
});

/**
 * @openapi
 * /api/projects/{projectId}/trends:
 *   get:
 *     summary: Get trend data for last 30 runs
 *     tags: [Trends]
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Array of run summaries for trend visualization
 *       404:
 *         description: Project not found
 */
router.get('/:projectId/trends', (req, res) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const trends = db.prepare(`
    SELECT uploaded_at, total, passed, failed, skipped, errors, duration, run_name
    FROM test_runs
    WHERE project_id = ?
    ORDER BY uploaded_at DESC
    LIMIT 30
  `).all(req.params.projectId);

  res.json(trends.reverse());
});

module.exports = router;
