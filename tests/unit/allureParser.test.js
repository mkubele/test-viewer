'use strict';
const { parseAllureZip } = require('../../src/utils/allureParser');
const { buildAllureZip, buildMixedResultsZip } = require('../helpers/allureFixtures');

describe('parseAllureZip', () => {
  test('groups tests by suite label', () => {
    const buf = buildAllureZip([
      { name: 'T1', status: 'passed', suite: 'Suite A' },
      { name: 'T2', status: 'passed', suite: 'Suite B' },
      { name: 'T3', status: 'passed', suite: 'Suite A' },
    ]);
    const { suites } = parseAllureZip(buf);
    expect(suites).toHaveLength(2);
    const suiteA = suites.find(s => s.name === 'Suite A');
    expect(suiteA.tests).toBe(2);
  });

  test('falls back to parentSuite label when suite label missing', () => {
    const AdmZip = require('adm-zip');
    const { randomUUID } = require('crypto');
    const zip = new AdmZip();
    const uuid = randomUUID();
    const result = {
      name: 'T1', status: 'passed', start: Date.now() - 100, stop: Date.now(),
      labels: [{ name: 'parentSuite', value: 'Parent Suite' }],
      steps: [],
    };
    zip.addFile(`${uuid}-result.json`, Buffer.from(JSON.stringify(result)));
    const { suites } = parseAllureZip(zip.toBuffer());
    expect(suites[0].name).toBe('Parent Suite');
  });

  test('falls back to Default Suite when no suite labels', () => {
    const AdmZip = require('adm-zip');
    const { randomUUID } = require('crypto');
    const zip = new AdmZip();
    const uuid = randomUUID();
    const result = { name: 'T1', status: 'passed', labels: [], steps: [] };
    zip.addFile(`${uuid}-result.json`, Buffer.from(JSON.stringify(result)));
    const { suites } = parseAllureZip(zip.toBuffer());
    expect(suites[0].name).toBe('Default Suite');
  });

  test('maps broken status to error', () => {
    const buf = buildAllureZip([{ name: 'T1', status: 'broken', suite: 'S' }]);
    const { suites } = parseAllureZip(buf);
    expect(suites[0].testCases[0].status).toBe('error');
  });

  test('computes correct totals for mixed results', () => {
    const buf = buildMixedResultsZip();
    const { totals } = parseAllureZip(buf);
    expect(totals.total).toBe(4);
    expect(totals.passed).toBe(2);
    expect(totals.failed).toBe(0);
    expect(totals.errors).toBe(1); // broken -> error
    expect(totals.skipped).toBe(1);
    expect(totals.duration).toBeGreaterThanOrEqual(0);
  });

  test('inlines attachment HTML content into step attachments', () => {
    const AdmZip = require('adm-zip');
    const { randomUUID } = require('crypto');
    const zip = new AdmZip();
    const uuid = randomUUID();
    const attSource = `${randomUUID()}-attachment.html`;
    const attContent = '<h4>Request</h4><pre>GET /api</pre>';
    zip.addFile(attSource, Buffer.from(attContent));
    const result = {
      name: 'T1', status: 'passed', labels: [], steps: [{
        name: 'HTTP call', status: 'passed', steps: [],
        attachments: [{ name: 'Request', source: attSource, type: 'text/html' }],
      }],
    };
    zip.addFile(`${uuid}-result.json`, Buffer.from(JSON.stringify(result)));
    const { suites } = parseAllureZip(zip.toBuffer());
    const att = suites[0].testCases[0];
    const steps = JSON.parse(att.steps);
    expect(steps[0].attachments[0].content).toBe(attContent);
  });

  test('returns null for attachment content when source not in ZIP', () => {
    const AdmZip = require('adm-zip');
    const { randomUUID } = require('crypto');
    const zip = new AdmZip();
    const uuid = randomUUID();
    const result = {
      name: 'T1', status: 'passed', labels: [], steps: [{
        name: 'step', status: 'passed', steps: [],
        attachments: [{ name: 'missing', source: 'nonexistent-attachment.html', type: 'text/html' }],
      }],
    };
    zip.addFile(`${uuid}-result.json`, Buffer.from(JSON.stringify(result)));
    const { suites } = parseAllureZip(zip.toBuffer());
    const steps = JSON.parse(suites[0].testCases[0].steps);
    expect(steps[0].attachments[0].content).toBeNull();
  });

  test('handles nested steps recursively', () => {
    const AdmZip = require('adm-zip');
    const { randomUUID } = require('crypto');
    const zip = new AdmZip();
    const uuid = randomUUID();
    const result = {
      name: 'T1', status: 'passed', labels: [], steps: [{
        name: 'parent', status: 'passed', attachments: [],
        steps: [{ name: 'child', status: 'passed', attachments: [], steps: [] }],
      }],
    };
    zip.addFile(`${uuid}-result.json`, Buffer.from(JSON.stringify(result)));
    const { suites } = parseAllureZip(zip.toBuffer());
    const steps = JSON.parse(suites[0].testCases[0].steps);
    expect(steps[0].steps[0].name).toBe('child');
  });

  test('skips unparseable result JSON entries gracefully', () => {
    const AdmZip = require('adm-zip');
    const { randomUUID } = require('crypto');
    const zip = new AdmZip();
    zip.addFile(`${randomUUID()}-result.json`, Buffer.from('not valid json{{{'));
    zip.addFile(`${randomUUID()}-result.json`, Buffer.from(JSON.stringify({ name: 'Good', status: 'passed', labels: [], steps: [] })));
    expect(() => parseAllureZip(zip.toBuffer())).not.toThrow();
    const { totals } = parseAllureZip(zip.toBuffer());
    expect(totals.total).toBe(1);
  });

  test('parses historyId and fullName from result JSON', () => {
    const buf = buildAllureZip([{
      name: 'T1', status: 'passed', suite: 'S',
      historyId: 'my-history-id', fullName: 'com.example.MyTest.t1',
    }]);
    const { suites } = parseAllureZip(buf);
    expect(suites[0].testCases[0].historyId).toBe('my-history-id');
    expect(suites[0].testCases[0].fullName).toBe('com.example.MyTest.t1');
  });
});
