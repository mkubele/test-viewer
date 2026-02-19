import AdmZip from 'adm-zip'
import { randomUUID } from 'crypto'

const BASE_URL = 'http://localhost:3001'
const CREDS = Buffer.from('admin:e2epassword').toString('base64')
const AUTH = { Authorization: `Basic ${CREDS}` }

export async function createProject(request, name) {
  const res = await request.post(`${BASE_URL}/api/projects`, {
    data: { name },
    headers: { 'Content-Type': 'application/json', ...AUTH },
  })
  return res.json()
}

export async function deleteProject(request, id) {
  await request.delete(`${BASE_URL}/api/projects/${id}`, { headers: AUTH })
}

export async function uploadRun(request, projectId, zipBuffer, runName = 'E2E Run') {
  const res = await request.post(`${BASE_URL}/api/projects/${projectId}/runs`, {
    multipart: {
      files: { name: 'results.zip', mimeType: 'application/zip', buffer: zipBuffer },
      run_name: runName,
    },
    headers: AUTH,
  })
  return res.json()
}

/**
 * Build an Allure ZIP in memory with the given test results.
 * @param {Array<{name, status, suite?, historyId?, fullName?}>} tests
 * @returns {Buffer}
 */
export function buildAllureZip(tests) {
  const zip = new AdmZip()
  for (const t of tests) {
    const uuid = randomUUID()
    const result = {
      uuid,
      name: t.name,
      fullName: t.fullName || t.name,
      historyId: t.historyId || uuid,
      status: t.status,
      statusDetails: t.message ? { message: t.message } : {},
      start: Date.now() - 500,
      stop: Date.now(),
      labels: [{ name: 'suite', value: t.suite || 'Default Suite' }],
      steps: [],
      parameters: [],
    }
    zip.addFile(`${uuid}-result.json`, Buffer.from(JSON.stringify(result)))
  }
  return zip.toBuffer()
}

/**
 * Log in via the browser UI (fills the login form).
 */
export async function loginViaUI(page, username = 'admin', password = 'e2epassword') {
  await page.goto('/login')
  await page.fill('input[placeholder="Enter username"]', username)
  await page.fill('input[placeholder="Enter password"]', password)
  await page.click('button[type="submit"]')
  await page.waitForURL('**/dashboard')
}

/**
 * Set localStorage auth directly (faster than going through login form).
 */
export async function setAuthStorage(page, username = 'admin', password = 'e2epassword') {
  await page.goto('/login')
  await page.evaluate(([u, p]) => {
    localStorage.setItem('rv_user', u)
    localStorage.setItem('rv_pass', p)
  }, [username, password])
}
