const cheerio = require('cheerio');
async function testMFC() {
  const url = 'https://myfigurecollection.net/browse.v4.php?keyword=attack+on+titan';
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
  const html = await response.text();
  console.log('MFC HTML size:', html.length);
  const $ = cheerio.load(html);
  const items = [];
  $('a.item-icon').each((i, el) => {
    if(i >= 3) return;
    const imgUrl = $(el).find('img').attr('src');
    items.push(imgUrl);
  });
  console.log(items);
}
testMFC();
