import { test, expect } from '@playwright/test'

const E2E_USERNAME = process.env.E2E_USERNAME
const E2E_PASSWORD = process.env.E2E_PASSWORD

test.describe('Core School Flow: Login -> Upload -> Grade -> WhatsApp', () => {
  test('unauthenticated users are redirected to login from dashboard & uploads', async ({ page }) => {
    await page.goto('/dashboard/uploads')
    await expect(page).toHaveURL(/\/login/)
    await expect(page.locator('input[name="username"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
  })

  test('login shows error on invalid credentials', async ({ page }) => {
    await page.goto('/login')
    await page.fill('input[name="username"]', 'invalid_e2e_user')
    await page.fill('input[name="password"]', 'wrong_password_123')
    await page.click('button[type="submit"]')
    await expect(page.getByText(/invalid username or password/i)).toBeVisible({ timeout: 10_000 })
  })

  test('authenticated flow: login -> upload -> manual grade -> whatsapp queue', async ({ page }) => {
    test.skip(!E2E_USERNAME || !E2E_PASSWORD, 'Set E2E_USERNAME and E2E_PASSWORD to run authenticated e2e flow')

    // 1. Login
    await page.goto('/login')
    await page.fill('input[name="username"]', E2E_USERNAME!)
    await page.fill('input[name="password"]', E2E_PASSWORD!)
    await page.click('button[type="submit"]')
    await page.waitForURL(/\/(dashboard|admin)/, { timeout: 15_000 })

    // 2. Upload tab (Excel upload + Group A/B/C & Remedial Task controls)
    await page.goto('/dashboard/uploads?tab=upload')
    await expect(page.getByText(/Import Data/i)).toBeVisible()
    await expect(page.getByText(/Group A \/ B \/ C Total Marks/i)).toBeVisible()

    // 3. Grade / Manual Entry & Online Tests
    await page.goto('/dashboard/uploads?tab=manual')
    await expect(page.getByText(/Manual Marks Entry/i)).toBeVisible()
    await page.goto('/dashboard/online-tests')
    await expect(page).toHaveURL(/\/dashboard\/online-tests/)

    // 4. WhatsApp Queue & Connection
    await page.goto('/dashboard/uploads?tab=queue')
    await expect(page.getByText(/WhatsApp Connection/i)).toBeVisible()
    await expect(page.getByText(/WhatsApp Message Queue/i)).toBeVisible()
  })
})
