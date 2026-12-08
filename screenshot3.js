const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  
  await page.goto('http://localhost:3000/login');
  await page.waitForTimeout(1000);
  
  // Use evaluate to fill and submit
  await page.evaluate(() => {
    document.querySelector('input[name="username"]').value = 'admin';
    document.querySelector('input[name="password"]').value = 'password123';
  });
  await page.click('button[type="submit"]');
  await page.waitForTimeout(5000);
  console.log('URL after login:', page.url());
  await page.screenshot({ path: 'screenshot-dashboard-light.png', fullPage: true });
  
  await browser.close();
})();
