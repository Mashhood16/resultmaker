const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  
  await page.goto('http://localhost:3000');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'screenshot-landing-light.png', fullPage: true });
  console.log('Landing done');
  
  await page.goto('http://localhost:3000/login');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'screenshot-login-light.png', fullPage: true });
  console.log('Login done');
  
  await page.goto('http://localhost:3000/parent');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'screenshot-parent-light.png', fullPage: true });
  console.log('Parent done');
  
  await browser.close();
})();
