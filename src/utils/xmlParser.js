const { XMLParser } = require('fast-xml-parser');

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  allowBooleanAttributes: true,
  parseAttributeValue: true
});

function parseJUnitXML(xmlContent) {
  const parsed = parser.parse(xmlContent);

  let suiteNodes = [];

  if (parsed.testsuites) {
    const ts = parsed.testsuites.testsuite;
    if (Array.isArray(ts)) {
      suiteNodes = ts;
    } else if (ts) {
      suiteNodes = [ts];
    }
  } else if (parsed.testsuite) {
    suiteNodes = Array.isArray(parsed.testsuite) ? parsed.testsuite : [parsed.testsuite];
  } else {
    throw new Error('Invalid JUnit XML: no <testsuite> or <testsuites> element found');
  }

  const totals = { total: 0, passed: 0, failed: 0, skipped: 0, errors: 0, duration: 0 };
  const suites = [];

  for (const suite of suiteNodes) {
    const suiteName = suite['@_name'] || 'Unknown Suite';
    const suiteTime = parseFloat(suite['@_time']) || 0;
    const suiteTests = parseInt(suite['@_tests']) || 0;
    const suiteFailures = parseInt(suite['@_failures']) || 0;
    const suiteErrors = parseInt(suite['@_errors']) || 0;
    const suiteSkipped = parseInt(suite['@_skipped']) || 0;

    let caseNodes = suite.testcase || [];
    if (!Array.isArray(caseNodes)) {
      caseNodes = [caseNodes];
    }

    const testCases = caseNodes.map(tc => {
      let status = 'passed';
      let message = null;
      let stackTrace = null;

      if (tc.failure) {
        status = 'failed';
        const f = typeof tc.failure === 'object' ? tc.failure : {};
        message = f['@_message'] || null;
        stackTrace = f['#text'] || (typeof tc.failure === 'string' ? tc.failure : null);
      } else if (tc.error) {
        status = 'error';
        const e = typeof tc.error === 'object' ? tc.error : {};
        message = e['@_message'] || null;
        stackTrace = e['#text'] || (typeof tc.error === 'string' ? tc.error : null);
      } else if (tc.skipped !== undefined) {
        status = 'skipped';
        if (typeof tc.skipped === 'object') {
          message = tc.skipped['@_message'] || null;
        }
      }

      return {
        name: tc['@_name'] || 'Unknown Test',
        classname: tc['@_classname'] || null,
        time: parseFloat(tc['@_time']) || 0,
        status,
        message,
        stackTrace
      };
    });

    const suitePassed = testCases.filter(tc => tc.status === 'passed').length;
    const suiteFailed = testCases.filter(tc => tc.status === 'failed').length;
    const suiteErrorCount = testCases.filter(tc => tc.status === 'error').length;
    const suiteSkippedCount = testCases.filter(tc => tc.status === 'skipped').length;

    suites.push({
      name: suiteName,
      tests: suiteTests || testCases.length,
      failures: suiteFailures || suiteFailed,
      errors: suiteErrors || suiteErrorCount,
      skipped: suiteSkipped || suiteSkippedCount,
      time: suiteTime,
      testCases
    });

    totals.total += suiteTests || testCases.length;
    totals.passed += suitePassed;
    totals.failed += suiteFailures || suiteFailed;
    totals.skipped += suiteSkipped || suiteSkippedCount;
    totals.errors += suiteErrors || suiteErrorCount;
    totals.duration += suiteTime;
  }

  return { suites, totals };
}

module.exports = { parseJUnitXML };
