'use strict';
const AdmZip = require('adm-zip');
const { randomUUID } = require('crypto');

/**
 * @param {Array<{name, status, suite?, historyId?, fullName?, message?, steps?, attachments?}>} tests
 * @returns {Buffer}
 */
function buildAllureZip(tests) {
  const zip = new AdmZip();

  for (const t of tests) {
    const uuid = randomUUID();
    const suiteName = t.suite || 'Default Suite';

    const result = {
      uuid,
      name: t.name,
      fullName: t.fullName || t.name,
      historyId: t.historyId || null,
      status: t.status,
      statusDetails: t.message ? { message: t.message, trace: t.trace || null } : {},
      start: Date.now() - 1000,
      stop: Date.now(),
      labels: [{ name: 'suite', value: suiteName }],
      steps: t.steps || [],
      parameters: t.parameters || [],
    };

    // Add attachment HTML files referenced in steps
    if (t.attachments) {
      for (const att of t.attachments) {
        zip.addFile(att.source, Buffer.from(att.content, 'utf-8'));
        // add attachment reference to steps
        result.steps.push({
          name: 'Attachment step',
          status: 'passed',
          attachments: [{ name: att.name, source: att.source, type: 'text/html' }],
          steps: [],
        });
      }
    }

    zip.addFile(`${uuid}-result.json`, Buffer.from(JSON.stringify(result), 'utf-8'));
  }

  return zip.toBuffer();
}

/**
 * Returns a ZIP with 4 tests: 1 passed (Auth Suite), 1 broken/error + 1 passed + 1 skipped (Shop Suite)
 */
function buildMixedResultsZip() {
  return buildAllureZip([
    { name: 'Login works', status: 'passed', suite: 'Auth Suite', historyId: 'hist-login', fullName: 'auth.LoginTest.loginWorks' },
    { name: 'Checkout fails', status: 'broken', suite: 'Shop Suite', message: 'NPE at line 42', historyId: 'hist-checkout', fullName: 'shop.CheckoutTest.checkoutFails' },
    { name: 'Search works', status: 'passed', suite: 'Shop Suite', historyId: 'hist-search', fullName: 'shop.SearchTest.searchWorks' },
    { name: 'Cart skipped', status: 'skipped', suite: 'Shop Suite', historyId: 'hist-cart', fullName: 'shop.CartTest.cartSkipped' },
  ]);
}

module.exports = { buildAllureZip, buildMixedResultsZip };
