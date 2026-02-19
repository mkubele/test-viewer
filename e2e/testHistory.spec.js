import { test, expect } from '@playwright/test'
import { createProject, deleteProject, uploadRun, buildAllureZip, setAuthStorage } from './fixtures/seed'

test.describe('Test History', () => {
  let projectId

  test.beforeEach(async ({ request, page }) => {
    const p = await createProject(request, `History-E2E-${Date.now()}`)
    projectId = p.id

    const zipBuf = buildAllureZip([
      { name: 'Login works', status: 'passed', suite: 'Auth', historyId: 'hist-login', fullName: 'auth.Login.works' },
      { name: 'Checkout fails', status: 'failed', suite: 'Shop', historyId: 'hist-checkout', fullName: 'shop.Checkout.fails' },
    ])
    await uploadRun(request, projectId, zipBuf, 'History Run 1')

    await setAuthStorage(page)
    await page.goto(`/projects/${projectId}`)
  })

  test.afterEach(async ({ request }) => {
    if (projectId) await deleteProject(request, projectId)
  })

  test('Test History tab shows tests', async ({ page }) => {
    await page.click('button:has-text("Test History")')
    await expect(page.getByText('Login works')).toBeVisible({ timeout: 10000 })
    await expect(page.getByText('Checkout fails')).toBeVisible({ timeout: 10000 })
  })

  test('Search filters rows (debounced ~300ms)', async ({ page }) => {
    await page.click('button:has-text("Test History")')
    await expect(page.getByText('Login works')).toBeVisible({ timeout: 10000 })

    await page.fill('input[placeholder="Search tests..."]', 'Login')
    await page.waitForTimeout(400) // wait for debounce

    await expect(page.getByText('Login works')).toBeVisible()
    await expect(page.getByText('Checkout fails')).not.toBeVisible()
  })

  test('Clicking test row opens TestTrendModal', async ({ page }) => {
    await page.click('button:has-text("Test History")')
    await expect(page.getByText('Login works')).toBeVisible({ timeout: 10000 })

    await page.click('tr:has-text("Login works")')

    // Modal should appear with trend data
    await expect(page.getByRole('dialog').or(page.locator('.fixed.inset-0')).first()).toBeVisible({ timeout: 5000 })
  })

  test('Modal shows run rows that can navigate to run detail', async ({ page }) => {
    await page.click('button:has-text("Test History")')
    await expect(page.getByText('Login works')).toBeVisible({ timeout: 10000 })

    await page.click('tr:has-text("Login works")')

    // Click the run row in the modal
    const runRow = page.locator('tr').filter({ hasText: 'History Run 1' }).first()
    await expect(runRow).toBeVisible({ timeout: 5000 })
    await runRow.click()

    // Should navigate to run detail
    await expect(page).toHaveURL(/\/runs\/\d+/, { timeout: 5000 })
  })
})
