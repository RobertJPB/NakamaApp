const fs = require('fs');
async function test() {
  const url = `https://www.cdjapan.co.jp/search3?q=Naruto`;
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    }
  });
  const html = await response.text();
  fs.writeFileSync('cdjapan_test.html', html);
  console.log('Saved to cdjapan_test.html');
}
test();
