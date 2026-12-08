const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  
  // Light mode dashboard
  const contextLight = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageLight = await contextLight.newPage();
  
  // Try to login
  await pageLight.goto('http://localhost:3000/login');
  await pageLight.waitForTimeout(1000);
  await pageLight.fill('input[name="username"]', 'admin');
  await pageLight.fill('input[name="password"]', 'password123');
  await pageLight.click('button[type="submit"]');
  await pageLight.waitForTimeout(3000);
  await pageLight.screenshot({ path: 'screenshot-dashboard-light.png', fullPage: true });
  console.log('Dashboard light done', pageLight.url());
  
  // Dark mode
  const contextDark = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageDark = await contextDark.newPage();
  await pageDark.goto('http://localhost:3000/login');
  await pageDark.waitForTimeout(1000);
  // Toggle dark mode via localStorage
  await pageDark.evaluate(() => localStorage.setItem('theme', 'dark'));
  await pageDark.reload();
  await pageDark.waitForTimeout(1000);
  await pageDark.fill('input[name="username"]', 'admin');
  await pageDark.fill('input[name="password"]', 'password123');
  await pageDark.click('button[type="submit"]');
  await pageDark.waitForTimeout(3000);
  await pageDark.screenshot({ path: 'screenshot-dashboard-dark.png', fullPage: true });
  console.log('Dashboard dark done', pageDark.url());
  
  await browser.close();
})();
