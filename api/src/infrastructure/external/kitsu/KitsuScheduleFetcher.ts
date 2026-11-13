/**
 * Horario semanal de respaldo con Kitsu, para cuando Jikan no responde.
 *
 * Kitsu no da el día de emisión directamente. Se usa `nextRelease` (fecha y hora del
 * próximo episodio, en hora de Japón) cuando existe y, si no, el día de la semana del
 * estreno: las series de temporada se emiten cada semana ese mismo día.
 */

const DIAS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const PAGINAS = 5 // 5 × 20 = las 100 series en emisión más seguidas
const MAX_ANTIGUEDAD_MS = 1000 * 60 * 60 * 24 * 270 // sin nextRelease, solo series de los últimos ~9 meses

type KitsuAnime = {
  id: string
  attributes: {
    canonicalTitle?: string
    titles?: Record<string, string>
    nextRelease?: string | null
    startDate?: string | null
    averageRating?: string | null
    posterImage?: { small?: string; medium?: string; original?: string } | null
  }
}

export type HorarioItem = {
  externalId: string
  title: string
  images: { jpg: { image_url: string } }
  score?: number
  broadcast?: { time: string; timezone: 'Asia/Tokyo' }
  day: string
}

let cacheLista: { datos: HorarioItem[]; hasta: number } | null = null

async function pedirPagina(offset: number): Promise<KitsuAnime[]> {
  const params = new URLSearchParams({
    'filter[status]': 'current',
    'filter[subtype]': 'TV',
    sort: '-userCount',
    'page[limit]': '20',
    'page[offset]': String(offset),
    'fields[anime]': 'canonicalTitle,titles,nextRelease,startDate,averageRating,posterImage',
  })
  const r = await fetch(`https://kitsu.io/api/edge/anime?${params}`, {
    headers: { Accept: 'application/vnd.api+json' },
    signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) throw new Error(`Kitsu HTTP ${r.status}`)
  const json = (await r.json()) as { data?: KitsuAnime[] }
  return json.data ?? []
}

function aItem(a: KitsuAnime, ahora: number): HorarioItem | null {
  const at = a.attributes
  const titulo = at.canonicalTitle || at.titles?.en_jp || at.titles?.en
  const imagen = at.posterImage?.medium || at.posterImage?.small || at.posterImage?.original
  if (!titulo || !imagen) return null

  let day: string | null = null
  let broadcast: HorarioItem['broadcast']

  if (at.nextRelease) {
    // "2026-11-15T09:30:00.000+09:00": fecha y hora ya en hora de Japón
    const m = at.nextRelease.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
    if (m) {
      day = DIAS[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()]
      broadcast = { time: `${m[4]}:${m[5]}`, timezone: 'Asia/Tokyo' }
    }
  }
  if (!day && at.startDate) {
    const inicio = Date.parse(`${at.startDate}T00:00:00Z`)
    if (Number.isNaN(inicio) || ahora - inicio > MAX_ANTIGUEDAD_MS) return null
    day = DIAS[new Date(inicio).getUTCDay()]
  }
  if (!day) return null

  const nota = at.averageRating ? Number(at.averageRating) / 10 : undefined
  return {
    externalId: a.id,
    title: titulo,
    images: { jpg: { image_url: imagen } },
    score: nota && !Number.isNaN(nota) ? Math.round(nota * 100) / 100 : undefined,
    broadcast,
    day,
  }
}

async function obtenerTodos(): Promise<HorarioItem[]> {
  if (cacheLista && cacheLista.hasta > Date.now()) return cacheLista.datos
  const paginas = await Promise.all(
    Array.from({ length: PAGINAS }, (_, i) => pedirPagina(i * 20).catch(() => [] as KitsuAnime[]))
  )
  const ahora = Date.now()
  // Las páginas de Kitsu pueden solaparse: una entrada por id
  const unicos = Array.from(new Map(paginas.flat().map(a => [a.id, a])).values())
  const datos = unicos
    .map(a => aItem(a, ahora))
    .filter((x): x is HorarioItem => !!x)
  if (datos.length > 0) cacheLista = { datos, hasta: Date.now() + 1000 * 60 * 60 * 6 }
  return datos
}

/** Series de ese día ('monday'...'sunday'), ordenadas por nota */
export async function obtenerHorarioKitsu(day: string): Promise<HorarioItem[]> {
  const todos = await obtenerTodos()
  return todos.filter(a => a.day === day).sort((a, b) => (b.score || 0) - (a.score || 0))
}
