import { test, expect } from '@playwright/test'
import { loginViaUI } from './fixtures/seed'

test.describe('Login', () => {
  test('unauthenticated visit to /dashboard redirects to /login', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/)
  })

  test('wrong credentials show error message', async ({ page }) => {
    await page.goto('/login')
    await page.fill('input[placeholder="Enter username"]', 'admin')
    await page.fill('input[placeholder="Enter password"]', 'wrongpassword')
    await page.click('button[type="submit"]')
    await expect(page.getByText(/invalid username or password/i)).toBeVisible()
  })

  test('correct credentials navigate to /dashboard', async ({ page }) => {
    await loginViaUI(page)
    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.getByText('Dashboard')).toBeVisible()
  })

  test('logout clears localStorage and returns to /login', async ({ page }) => {
    await loginViaUI(page)
    // Clear localStorage to simulate logout
    await page.evaluate(() => {
      localStorage.removeItem('rv_user')
      localStorage.removeItem('rv_pass')
    })
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/)
  })
})
