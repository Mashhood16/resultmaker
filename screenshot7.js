const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  
  await page.goto('http://localhost:3000');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'screenshot-landing-light2.png', fullPage: true });
  console.log('Landing done');
  
  await page.goto('http://localhost:3000/login');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'screenshot-login-light2.png', fullPage: true });
  console.log('Login done');
  
  await browser.close();
})();
