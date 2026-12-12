# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: mobile-nav-debug.spec.ts >> mobile more popup
- Location: e2e\mobile-nav-debug.spec.ts:3:1

# Error details

```
TimeoutError: page.waitForURL: Timeout 60000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
============================================================
```

# Page snapshot

```yaml
- generic [active] [ref=f1e1]:
  - navigation [ref=f1e2]:
    - generic [ref=f1e3]:
      - link [ref=f1e4] [cursor=pointer]:
        - /url: /
        - img "CendroClass Logo" [ref=f1e5]
        - text: CendroClass
      - generic [ref=f1e6]:
        - button "Toggle theme" [ref=f1e7]
        - link [ref=f1e16] [cursor=pointer]:
          - /url: /login
          - button "Sign InLogin" [ref=f1e17]
  - generic [ref=f1e23]:
    - generic [ref=f1e24]:
      - heading "Welcome Back" [level=3] [ref=f1e25]
      - paragraph [ref=f1e26]: Sign in to manage your school's results.
    - generic [ref=f1e27]:
      - generic [ref=f1e28]:
        - generic [ref=f1e29]:
          - text: Username
          - textbox "Username" [ref=f1e30]:
            - /placeholder: Enter your username
        - generic [ref=f1e31]:
          - generic [ref=f1e32]: Password
          - generic [ref=f1e33]:
            - textbox "Password" [ref=f1e34]:
              - /placeholder: ••••••••
            - button "Show password" [ref=f1e35]
        - button "Sign In" [ref=f1e39]
      - generic [ref=f1e40]:
        - link "Are you a parent? Open Parent Portal →" [ref=f1e41] [cursor=pointer]:
          - /url: /parent
        - paragraph [ref=f1e42]: Need an account? Contact your school administrator.
  - region "Notifications alt+T"
```

# Test source

```ts
  1  | import { test } from '@playwright/test'
  2  | 
  3  | test('mobile more popup', async ({ page, context }) => {
  4  |   await page.setViewportSize({ width: 390, height: 844 })
  5  |   await page.goto('/login', { timeout: 60000 })
  6  |   await page.fill('input[name="username"]', 'admin')
  7  |   await page.fill('input[name="password"]', 'password123')
  8  |   await page.click('button[type="submit"]')
> 9  |   await page.waitForURL(/\/(dashboard|admin)/, { timeout: 60000 })
     |              ^ TimeoutError: page.waitForURL: Timeout 60000ms exceeded.
  10 |   await context.addCookies([{
  11 |     name: 'admin_school_context',
  12 |     value: 'cmt953c1f00006unixwwe61c8.Axy3X8XzoOR3-7KW8hYaeb8WNlttspRgyV_Tj0L-D2s',
  13 |     domain: '127.0.0.1',
  14 |     path: '/',
  15 |   }])
  16 |   await page.goto('/dashboard/uploads', { timeout: 60000 })
  17 |   await page.waitForTimeout(2000)
  18 |   await page.evaluate(() => {
  19 |     document.querySelectorAll('div.fixed.inset-0').forEach((el) => (el as HTMLElement).remove())
  20 |   })
  21 |   await page.waitForTimeout(300)
  22 |   await page.click('button:has-text("More")')
  23 |   await page.waitForTimeout(800)
  24 |   await page.screenshot({ path: 'mobile-more.png', fullPage: true })
  25 | })
```