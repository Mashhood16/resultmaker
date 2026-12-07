import { test, expect } from '@playwright/test'

test.describe('Export & compliance pages', () => {
  test('privacy, terms, data-deletion pages render', async ({ page }) => {
    for (const path of ['/privacy', '/terms', '/data-deletion']) {
      await page.goto(path)
      await expect(page).toHaveURL(new RegExp(path))
      await expect(page.locator('h1')).toBeVisible()
    }
  })

  test('export API requires authentication', async ({ request }) => {
    const res = await request.get('/api/export?type=roster')
    expect(res.status()).toBe(401)
  })
})
