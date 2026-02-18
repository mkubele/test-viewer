const AdmZip = require('adm-zip');

function enrichSteps(steps, attachmentMap) {
  return (steps || []).map(step => ({
    ...step,
    attachments: (step.attachments || []).map(att => ({
      name: att.name,
      type: att.type,
      content: attachmentMap.get(att.source) || null,
    })),
    steps: enrichSteps(step.steps, attachmentMap),
  }));
}

function parseAllureZip(buffer) {
  const zip = new AdmZip(buffer);
  const entries = zip.getEntries();

  // Build map of source filename -> HTML content for all attachments
  const attachmentMap = new Map();
  for (const entry of entries) {
    if (entry.entryName.endsWith('-attachment.html')) {
      const source = entry.entryName.split('/').pop();
      attachmentMap.set(source, entry.getData().toString('utf-8'));
    }
  }

  const results = [];
  for (const entry of entries) {
    if (entry.entryName.endsWith('-result.json')) {
      try {
        const json = JSON.parse(entry.getData().toString('utf-8'));
        results.push(json);
      } catch (e) {
        // skip unparseable entries
      }
    }
  }

  const suiteMap = new Map();

  for (const test of results) {
    const suiteName =
      test.labels?.find(l => l.name === 'suite')?.value ||
      test.labels?.find(l => l.name === 'parentSuite')?.value ||
      'Default Suite';

    if (!suiteMap.has(suiteName)) {
      suiteMap.set(suiteName, []);
    }

    const rawStatus = test.status || 'unknown';
    const status = rawStatus === 'broken' ? 'error' : rawStatus;

    const time = test.stop && test.start
      ? (test.stop - test.start) / 1000
      : (test.duration || 0) / 1000;

    suiteMap.get(suiteName).push({
      name: test.name,
      fullName: test.fullName || test.name,
      historyId: test.historyId || null,
      classname: test.labels?.find(l => l.name === 'testClass')?.value || null,
      time,
      status,
      message: test.statusDetails?.message || null,
      stackTrace: test.statusDetails?.trace || null,
      steps: JSON.stringify(enrichSteps(test.steps || [], attachmentMap)),
      parameters: JSON.stringify(test.parameters || []),
    });
  }

  const totals = { total: 0, passed: 0, failed: 0, skipped: 0, errors: 0, duration: 0 };
  const suites = [];

  for (const [name, testCases] of suiteMap) {
    const failures = testCases.filter(tc => tc.status === 'failed').length;
    const errors = testCases.filter(tc => tc.status === 'error').length;
    const skipped = testCases.filter(tc => tc.status === 'skipped').length;
    const time = testCases.reduce((sum, tc) => sum + tc.time, 0);

    suites.push({
      name,
      tests: testCases.length,
      failures,
      errors,
      skipped,
      time,
      testCases,
    });

    totals.total += testCases.length;
    totals.passed += testCases.filter(tc => tc.status === 'passed').length;
    totals.failed += failures;
    totals.errors += errors;
    totals.skipped += skipped;
    totals.duration += time;
  }

  return { suites, totals };
}

module.exports = { parseAllureZip };
