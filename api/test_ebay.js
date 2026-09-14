const cheerio = require('cheerio');

async function test() {
  const url = `https://www.ebay.com/sch/i.html?_nkw=Naruto`;
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    }
  });
  const html = await response.text();
  const $ = cheerio.load(html);
  
  const items = [];
  $('li.s-item').each((i, el) => {
    const title = $(el).find('.s-item__title span').first().text().trim() || $(el).find('.s-item__title').text().trim();
    const price = $(el).find('.s-item__price').first().text().trim();
    const imgEl = $(el).find('.s-item__image-img');
    const imgUrl = imgEl.attr('src') || imgEl.attr('data-src') || '';
    if (title) items.push({ title, price, imgUrl });
  });

  console.log('Items found:', items.length);
  console.log(items.slice(0, 3));
}
test();
