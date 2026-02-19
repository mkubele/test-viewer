import { test, expect } from '@playwright/test'
import { createProject, deleteProject, uploadRun, buildAllureZip, setAuthStorage } from './fixtures/seed'

test.describe('Browse', () => {
  let projectId
  let runId

  test.beforeEach(async ({ request, page }) => {
    const p = await createProject(request, `Browse-E2E-${Date.now()}`)
    projectId = p.id

    const zipBuf = buildAllureZip([
      { name: 'Test A', status: 'passed', suite: 'Suite 1', historyId: 'h1', fullName: 'pkg.TestA' },
      { name: 'Test B', status: 'passed', suite: 'Suite 1', historyId: 'h2', fullName: 'pkg.TestB' },
      { name: 'Test C', status: 'broken', suite: 'Suite 2', historyId: 'h3', fullName: 'pkg.TestC' },
      { name: 'Test D', status: 'failed', suite: 'Suite 2', historyId: 'h4', fullName: 'pkg.TestD' },
    ])
    const run = await uploadRun(request, projectId, zipBuf, 'My Browse Run')
    runId = run.id

    await setAuthStorage(page)
  })

  test.afterEach(async ({ request }) => {
    if (projectId) await deleteProject(request, projectId)
  })

  test('Dashboard shows project card with pass rate', async ({ page }) => {
    await page.goto('/dashboard')
    // 2 passed, 1 broken (error), 1 failed → pass rate = 50%
    await expect(page.getByText('50%')).toBeVisible({ timeout: 10000 })
  })

  test('Run table shows failed + errors combined count', async ({ page }) => {
    await page.goto(`/projects/${projectId}`)
    // broken(1) + failed(1) = 2 total failures
    await expect(page.locator('table tbody').getByText('2')).toBeVisible({ timeout: 10000 })
  })

  test('Run detail summary cards are correct', async ({ page }) => {
    await page.goto(`/projects/${projectId}/runs/${runId}`)
    await expect(page.getByText('4')).toBeVisible() // Total = 4
    await expect(page.getByText('2')).toBeVisible() // Passed = 2 AND Failed = 2 (both shown)
  })

  test('"Failed Tests (N)" shows all failed + error cases', async ({ page }) => {
    await page.goto(`/projects/${projectId}/runs/${runId}`)
    // 1 broken (→error) + 1 failed = 2 failed cases
    await expect(page.getByText(/Failed Tests \(2\)/i)).toBeVisible({ timeout: 10000 })
  })
})
