import { ILogger, NoopLogger } from '../../../ports/ILogger'
import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'

interface ItunesAlbum {
  collectionName?: string
  artistName?: string
  collectionPrice?: number
  artworkUrl100?: string
  collectionViewUrl?: string
}

export class ItunesProvider implements MerchandisingProvider {
  readonly name = 'Apple Music (OST)'
  private readonly logger: ILogger

  constructor(logger?: ILogger) {
    this.logger = logger || new NoopLogger()
  }

  async searchProducts(
    query: string,
    limit: number = 3,
    _fallbackImg?: string
  ): Promise<MerchandisingItem[]> {
    try {
      // Limpiar el sufijo que agrega MerchandisingScraperService
      const animeTitle = query.replace(/anime figure manga/gi, '').trim()
      if (!animeTitle) return []

      // Palabras clave significativas del título (≥3 letras)
      const titleWords = animeTitle
        .toLowerCase()
        .split(/\s+/)
        .filter((w: string) => w.length >= 3)

      const searchQuery = `${animeTitle} anime soundtrack`
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(searchQuery)}&entity=album&limit=${limit * 4}`

      const response = await fetch(url)
      if (!response.ok) throw new Error(`iTunes responded with status ${response.status}`)

      const data = (await response.json()) as { results?: ItunesAlbum[] }
      const items: MerchandisingItem[] = []

      if (data && data.results) {
        for (const album of data.results) {
          if (items.length >= limit) break

          const albumTitle: string = (album.collectionName || '').toLowerCase()
          const artistName: string = (album.artistName || '').toLowerCase()

          // Filtro de relevancia: el título del álbum O el artista deben contener
          // al menos una palabra significativa del anime (evita Tarzan, Cars, Toy Story…)
          const isRelevant = titleWords.some(
            (w: string) => albumTitle.includes(w) || artistName.includes(w)
          )
          if (!isRelevant) continue

          // Excluir singles/EPs con precio 0
          const price: number = album.collectionPrice ?? 0
          if (price <= 0) continue

          items.push({
            titulo: album.collectionName || 'Soundtrack',
            precio: `$${price.toFixed(2)}`,
            imagen: album.artworkUrl100
              ? album.artworkUrl100.replace('100x100bb', '600x600bb')
              : '',
            url: album.collectionViewUrl || '',
            tienda: this.name,
            tipoCss: 'itemCD',
            categoria: 'musica',
          })
        }
      }

      return items
    } catch (error) {
      this.logger.error({ err: error }, `[ItunesProvider] Error searching for ${query}:`)
      return []
    }
  }
}
