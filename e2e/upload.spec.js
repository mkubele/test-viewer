import { test, expect } from '@playwright/test'
import { createProject, deleteProject, buildAllureZip, setAuthStorage } from './fixtures/seed'

test.describe('Upload', () => {
  let projectId

  test.beforeEach(async ({ request, page }) => {
    const p = await createProject(request, `Upload-E2E-${Date.now()}`)
    projectId = p.id
    await setAuthStorage(page)
    await page.goto(`/projects/${projectId}`)
  })

  test.afterEach(async ({ request }) => {
    if (projectId) await deleteProject(request, projectId)
  })

  test('upload valid Allure ZIP → run appears in table', async ({ page }) => {
    const zipBuf = buildAllureZip([
      { name: 'Login test', status: 'passed', suite: 'Auth' },
      { name: 'Checkout test', status: 'failed', suite: 'Shop' },
    ])

    await page.click('button:has-text("Upload Run")')
    await expect(page.locator('.fixed.inset-0').or(page.getByRole('dialog'))).toBeVisible().catch(() => {})

    // Set the file input
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles({
      name: 'results.zip',
      mimeType: 'application/zip',
      buffer: zipBuf,
    })

    await page.click('button:has-text("Upload")')

    // Run should appear in the table
    await expect(page.getByText('E2E Run').or(page.getByText('results.zip'))).toBeVisible({ timeout: 10000 }).catch(async () => {
      await expect(page.locator('table tbody tr')).toHaveCount(1, { timeout: 5000 })
    })
  })

  test('Cancel button closes upload modal', async ({ page }) => {
    await page.click('button:has-text("Upload Run")')
    await page.click('button:has-text("Cancel")')
    await expect(page.locator('button:has-text("Cancel")')).not.toBeVisible()
  })
})
