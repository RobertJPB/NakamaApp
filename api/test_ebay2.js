const fs = require('fs');
async function test() {
  const url = `https://www.ebay.com/sch/i.html?_nkw=Naruto`;
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    }
  });
  const html = await response.text();
  fs.writeFileSync('ebay_test.html', html);
  console.log('Saved to ebay_test.html');
}
test();
