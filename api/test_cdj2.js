const fs = require('fs');
const cheerio = require('cheerio');
const html = fs.readFileSync('cdjapan_test.html');
const $ = cheerio.load(html);
const items = [];
$('.item-list li').each((i, el) => {
  const title = $(el).find('.title').text().trim();
  const price = $(el).find('.price').text().trim();
  const img = $(el).find('img.main-image').attr('src');
  if(title) items.push({title, price, img});
});
console.log('Found:', items.length);
console.log(items.slice(0, 3));
