import * as cheerio from 'cheerio'

async function testEbay() {
  const query = 'attack on titan figure'
  const url = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(query)}`

  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  })

  const html = await response.text()
  const $ = cheerio.load(html)

  const items: any[] = []
  $('li.s-item').each((i, el) => {
    if (items.length >= 2) return
    if ($(el).hasClass('s-item__pl-on-bottom')) return

    const title =
      $(el).find('.s-item__title span').first().text().trim() ||
      $(el).find('.s-item__title').text().trim()
    const price = $(el).find('.s-item__price').first().text().trim()
    const imgEl = $(el).find('.s-item__image-img')
    let imgUrl = imgEl.attr('src') || imgEl.attr('data-src') || ''

    if (imgUrl.includes('s-l140.webp') && imgEl.attr('data-src')) {
      imgUrl = imgEl.attr('data-src')!
    }

    if (title && title.toLowerCase() !== 'shop on ebay') {
      items.push({
        title,
        price,
        imgUrl: imgUrl.replace('s-l140', 's-l500').replace('s-l225', 's-l500'),
      })
    }
  })

  console.log(items)
}

testEbay()
