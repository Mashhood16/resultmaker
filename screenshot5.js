const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  
  await page.goto('http://localhost:3000/login');
  await page.waitForTimeout(3000); // Wait for hydration
  
  await page.fill('input[name="username"]', 'admin');
  await page.fill('input[name="password"]', 'password123');
  await page.waitForTimeout(500);
  
  // Press Enter instead of clicking
  await page.press('input[name="password"]', 'Enter');
  await page.waitForTimeout(5000);
  console.log('URL after login:', page.url());
  await page.screenshot({ path: 'screenshot-dashboard-light.png', fullPage: true });
  
  await browser.close();
})();
