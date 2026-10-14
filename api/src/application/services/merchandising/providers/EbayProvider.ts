import { ILogger, NoopLogger } from '../../../ports/ILogger'
import * as cheerio from 'cheerio'
import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'

export class EbayProvider implements MerchandisingProvider {
  readonly name = 'eBay'
  private readonly logger: ILogger

  constructor(logger?: ILogger) {
    this.logger = logger || new NoopLogger()
  }

  async searchProducts(query: string, limit: number = 4): Promise<MerchandisingItem[]> {
    try {
      const url = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(query)}`

      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      })

      if (!response.ok) {
        throw new Error(`eBay responded with status ${response.status}`)
      }

      const html = await response.text()
      const $ = cheerio.load(html)

      const items: MerchandisingItem[] = []

      // Determinar el tipoCss basado en la consulta
      let tipoCss: string | undefined = undefined
      if (query.includes('figure')) tipoCss = 'itemFigura'
      if (query.includes('shirt') || query.includes('hoodie')) tipoCss = 'itemCamiseta'
      if (query.includes('manga')) tipoCss = 'itemManga'
      if (query.includes('poster')) tipoCss = 'itemPoster'

      // En eBay, los resultados de búsqueda suelen estar en li.s-item
      $('li.s-item').each((i, el) => {
        if (items.length >= limit) return false

        // Saltar el primer item "Shop on eBay" si existe
        if ($(el).hasClass('s-item__pl-on-bottom')) return

        const title =
          $(el).find('.s-item__title span').first().text().trim() ||
          $(el).find('.s-item__title').text().trim()
        const price = $(el).find('.s-item__price').first().text().trim()
        const itemUrl = $(el).find('.s-item__link').attr('href') || ''

        // Obtener imagen, a veces src o data-src
        const imgEl = $(el).find('.s-item__image-img')
        let imgUrl = imgEl.attr('src') || imgEl.attr('data-src') || ''

        // Ignorar imágenes por defecto de carga de ebay o placeholders vacíos
        if (imgUrl.includes('s-l140.webp') && imgEl.attr('data-src')) {
          imgUrl = imgEl.attr('data-src')!
        }

        if (title && price && itemUrl && imgUrl && title.toLowerCase() !== 'shop on ebay') {
          items.push({
            titulo: title,
            precio: price,
            imagen: imgUrl.replace('s-l140', 's-l500').replace('s-l225', 's-l500'), // Intentar obtener alta resolución
            url: itemUrl,
            tienda: this.name,
            tipoCss,
          })
        }
      })

      return items
    } catch (error) {
      this.logger.error({ err: error }, `[EbayProvider] Error searching for ${query}:`)
      return []
    }
  }
}
