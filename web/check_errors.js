const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log('PAGE LOG ERROR:', msg.text());
    }
  });

  page.on('pageerror', error => {
    console.log('PAGE ERROR:', error.message);
  });

  page.on('requestfailed', request => {
    console.log('REQUEST FAILED:', request.url(), request.failure().errorText);
  });

  try {
    await page.goto('https://nakama-app-web.vercel.app/', { waitUntil: 'networkidle0', timeout: 15000 });
    console.log('Page loaded.');
  } catch (err) {
    console.log('Navigation Error:', err.message);
  }

  await browser.close();
})();
