import { ILogger, NoopLogger } from '../../../ports/ILogger'
import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'

/**
 * MangaVolumesProvider
 * ────────────────────
 * Busca volúmenes de manga en Open Library en paralelo:
 *   - Ediciones en inglés  (lang=eng)
 *   - Ediciones en español (lang=spa)
 *
 * Por cada tomo construye:
 *   - Portada real desde covers.openlibrary.org (cover_i o ISBN)
 *   - Link de compra en Amazon usando el ISBN del tomo
 *
 * API docs: https://openlibrary.org/dev/docs/api
 * No requiere API key, es completamente gratuita y pública.
 */
interface OpenLibraryDoc {
  key: string
  title?: string
  isbn?: string[]
  cover_i?: number
  language?: string[]
  _lang?: 'en' | 'es'
}

export class MangaVolumesProvider implements MerchandisingProvider {
  readonly name = 'Amazon'
  private readonly logger: ILogger

  constructor(logger?: ILogger) {
    this.logger = logger || new NoopLogger()
  }

  /** Resultados por idioma que pedimos a Open Library */
  private readonly OL_FETCH_LIMIT = 30

  async searchProducts(
    query: string,
    limit: number = 20,
    _fallbackImg?: string
  ): Promise<MerchandisingItem[]> {
    // Limpiar el sufijo que agrega MerchandisingScraperService
    const animeTitle = query.replace(/anime figure manga/gi, '').trim()
    if (!animeTitle) return []

    try {
      // ── 1. Dos búsquedas en paralelo: inglés + español ──
      const [docsEn, docsEs] = await Promise.all([
        this.fetchFromOpenLibrary(animeTitle, 'eng'),
        this.fetchFromOpenLibrary(animeTitle, 'spa'),
      ])

      this.logger.info(
        `[MangaVolumesProvider] Raw results → EN: ${docsEn.length}, ES: ${docsEs.length}`
      )

      // ── 2. Filtrar por relevancia — excluir ruido ──
      const titleLower = animeTitle.toLowerCase()

      // Palabras que indican que NO es un tomo del manga
      const NOISE_KEYWORDS = [
        'coloring',
        'colouring',
        'colorear',
        'journal',
        'diary',
        'notebook',
        'artbook',
        'art book',
        'sketchbook',
        'sketch',
        'guide',
        'cookbook',
        'coloriage',
        'livre de coloriage',
        'activity',
        'puzzle',
        'sticker',
        'fanfiction',
        'fan fiction',
        'unofficial',
        'unauthorized',
        'quiz',
        'trivia',
        'crossword',
        'word search',
        'composition',
        'planner',
      ]

      const filter = (doc: OpenLibraryDoc) => {
        const dt: string = (doc.title || '').toLowerCase()

        // Descartar si contiene palabras de ruido
        if (NOISE_KEYWORDS.some((kw) => dt.includes(kw))) return false

        // El título del doc debe contener el título del anime (o todas sus palabras clave)
        return (
          dt.includes(titleLower) ||
          titleLower
            .split(' ')
            .filter((w: string) => w.length > 2)
            .every((w: string) => dt.includes(w))
        )
      }

      const relevantEn = docsEn.filter(filter)
      const relevantEs = docsEs.filter(filter)

      // ── 3. Etiquetar cada doc con su idioma ──
      const taggedEn = relevantEn.map((d: OpenLibraryDoc) => ({ ...d, _lang: 'en' as const }))
      const taggedEs = relevantEs.map((d: OpenLibraryDoc) => ({ ...d, _lang: 'es' as const }))

      // ── 4. Intercalar: en, es, en, es… para mezclar ambos idiomas ──
      const interleaved: OpenLibraryDoc[] = []
      const maxLen = Math.max(taggedEn.length, taggedEs.length)
      for (let i = 0; i < maxLen; i++) {
        if (taggedEn[i]) interleaved.push(taggedEn[i])
        if (taggedEs[i]) interleaved.push(taggedEs[i])
      }

      // ── 5. Ordenar numéricamente por volumen y luego por calidad ──
      const getVolNumber = (t: string): number | null => {
        // Busca un número que puede estar precedido por vol, volume, tomo, tome
        const match = t.match(/\b(?:vol\.?|volume|tomo|tome)?\s*(\d+)\b/i)
        return match ? parseInt(match[1], 10) : null
      }

      const sorted = interleaved.sort((a: OpenLibraryDoc, b: OpenLibraryDoc) => {
        const aTitle: string = (a.title || '').toLowerCase()
        const bTitle: string = (b.title || '').toLowerCase()

        const aVol = getVolNumber(aTitle)
        const bVol = getVolNumber(bTitle)

        // Si ambos tienen número de volumen, ordenar numéricamente ascendente
        if (aVol !== null && bVol !== null) {
          if (aVol !== bVol) return aVol - bVol
        }

        // Priorizar el que sí tiene número de volumen
        if (aVol !== null && bVol === null) return -1
        if (bVol !== null && aVol === null) return 1

        // Fallback: si tienen el mismo número o ninguno tiene, ordenar por calidad de metadatos
        const aScore = (a.cover_i ? 2 : 0) + (a.isbn?.length ? 1 : 0)
        const bScore = (b.cover_i ? 2 : 0) + (b.isbn?.length ? 1 : 0)
        return bScore - aScore
      })

      // ── 6. Construir items, deduplicando por ISBN y título ──
      const items: MerchandisingItem[] = []
      const seenIsbns = new Set<string>()
      const seenTitles = new Set<string>()

      for (const doc of sorted) {
        if (items.length >= limit) break
        if (!doc.title) continue

        const isbn = this.getBestIsbn(doc.isbn)
        const normalizedTitle = doc.title.toLowerCase().trim()
        const titleKey = `${normalizedTitle}-${doc._lang}`
        const isbnKey = isbn ? `${isbn}-${doc._lang}` : null

        // Deduplicar: si ya tenemos ese ISBN o ese título exacto para este idioma, saltar
        if (isbnKey && seenIsbns.has(isbnKey)) continue
        if (seenTitles.has(titleKey)) continue

        // Necesitamos portada obligatoriamente para mostrar el producto
        const coverUrl = this.buildCoverUrl(doc)
        if (!coverUrl) continue

        if (isbnKey) seenIsbns.add(isbnKey)
        seenTitles.add(titleKey)

        // Link Amazon: por ISBN directo (lo más preciso posible)
        const buyUrl = isbn
          ? `https://www.amazon.com/s?k=${encodeURIComponent(isbn)}`
          : `https://www.amazon.com/s?k=${encodeURIComponent(doc.title + ' manga')}`

        items.push({
          titulo: doc.title,
          precio: '',
          imagen: coverUrl,
          url: buyUrl,
          tienda: this.name,
          categoria: 'mangas',
          tipoCss: 'itemManga',
          lang: doc._lang,
        })
      }

      this.logger.info(`[MangaVolumesProvider] Final: ${items.length} volumes for "${animeTitle}"`)
      return items
    } catch (error) {
      this.logger.error({ err: error }, `[MangaVolumesProvider] Error for "${animeTitle}":`)
      return []
    }
  }

  /**
   * Llama a la API de Open Library filtrada por idioma.
   * @param title  Título del anime/manga
   * @param lang   Código ISO 639-2: 'eng' (inglés) o 'spa' (español)
   */
  private async fetchFromOpenLibrary(
    title: string,
    lang: 'eng' | 'spa'
  ): Promise<OpenLibraryDoc[]> {
    const url =
      `https://openlibrary.org/search.json` +
      `?q=${encodeURIComponent(title + ' manga')}` +
      `&lang=${lang}` +
      `&subject=manga` +
      `&fields=key,title,isbn,cover_i,language` +
      `&limit=${this.OL_FETCH_LIMIT}`

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'NakamaApp/1.0 (contact@nakama.app)',
        Accept: 'application/json',
      },
    })

    if (!response.ok) {
      console.warn(
        { status: response.status },
        `[MangaVolumesProvider] Open Library [${lang}] responded ${response.status}`
      )
      return []
    }

    const data = (await response.json()) as { docs?: OpenLibraryDoc[] }
    return data?.docs ?? []
  }

  /**
   * Construye la URL de portada de Open Library.
   *
   * Prioridad:
   *   1. cover_i  → URL directa, siempre 200 con imagen real  ✅
   *   2. ISBN     → puede redirigir a archive.org; añadimos ?default=false
   *                 para que devuelva 404 si no hay portada en lugar de
   *                 la imagen "en blanco" genérica de Open Library.
   */
  private buildCoverUrl(doc: OpenLibraryDoc): string | null {
    if (doc.cover_i) {
      return `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
    }

    const isbn = this.getBestIsbn(doc.isbn)
    if (isbn) {
      // ?default=false → 404 si no hay portada (el frontend lo maneja mostrando el ícono)
      return `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`
    }

    return null
  }

  /**
   * Devuelve el mejor ISBN disponible.
   * Prefiere ISBN-13 (empieza con 978 o 979) sobre ISBN-10.
   */
  private getBestIsbn(isbns: string[] | undefined): string | null {
    if (!isbns || isbns.length === 0) return null
    const isbn13 = isbns.find((i) => i.startsWith('978') || i.startsWith('979'))
    return isbn13 || isbns[0]
  }
}
