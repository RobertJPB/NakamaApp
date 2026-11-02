// Horario semanal real a partir de los airingSchedules de AniList.
// Devuelve los elementos con la misma forma que /v4/schedules de Jikan para que el frontend no cambie.

const ANILIST_URL = 'https://graphql.anilist.co'
const DIAS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const JST_OFFSET_MS = 9 * 60 * 60 * 1000 // Los días de emisión se toman en hora de Japón, igual que Jikan
const DIA_MS = 24 * 60 * 60 * 1000
const FORMATOS_VALIDOS = new Set(['TV', 'TV_SHORT', 'ONA'])

const QUERY = `
  query ($desde: Int, $hasta: Int, $pagina: Int) {
    Page(page: $pagina, perPage: 50) {
      pageInfo { hasNextPage }
      airingSchedules(airingAt_greater: $desde, airingAt_lesser: $hasta, sort: TIME) {
        airingAt
        episode
        media {
          id
          idMal
          title { romaji english }
          coverImage { large }
          averageScore
          popularity
          genres
          isAdult
          countryOfOrigin
          format
          description(asHtml: false)
        }
      }
    }
  }
`

interface AniListAiring {
  airingAt: number
  episode: number
  media: {
    id: number
    idMal: number | null
    title: { romaji: string | null; english: string | null }
    coverImage: { large: string | null }
    averageScore: number | null
    popularity: number | null
    genres: string[]
    isAdult: boolean
    countryOfOrigin: string
    format: string | null
    description: string | null
  }
}

export interface HorarioItem {
  mal_id: number
  title: string
  images: { jpg: { image_url: string } }
  score: number | null
  broadcast: { day: string; time: string; timezone: string }
  genres: Array<{ name: string }>
  synopsis: string
  episode: number
}

/** Rango [inicio, fin) en segundos epoch del día pedido dentro de la semana actual (hora de Japón). */
export function rangoDiaSemanaJST(
  day: string,
  ahora = Date.now()
): { desde: number; hasta: number } {
  const objetivo = DIAS.indexOf(day)
  const ahoraJST = ahora + JST_OFFSET_MS
  const medianocheHoyJST = Math.floor(ahoraJST / DIA_MS) * DIA_MS
  const hoy = (new Date(medianocheHoyJST).getUTCDay() + 6) % 7 // lunes = 0
  const inicio = medianocheHoyJST + (objetivo - hoy) * DIA_MS - JST_OFFSET_MS
  return { desde: Math.floor(inicio / 1000), hasta: Math.floor((inicio + DIA_MS) / 1000) }
}

function horaJST(epochSeg: number): string {
  const d = new Date(epochSeg * 1000 + JST_OFFSET_MS)
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

export async function obtenerHorarioAniList(day: string): Promise<HorarioItem[]> {
  const { desde, hasta } = rangoDiaSemanaJST(day)
  const emisiones: AniListAiring[] = []

  for (let pagina = 1; pagina <= 3; pagina++) {
    const r = await fetch(ANILIST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: QUERY, variables: { desde: desde - 1, hasta, pagina } }),
      signal: AbortSignal.timeout(6000),
    })
    if (!r.ok) throw new Error(`AniList HTTP ${r.status}`)
    const json = (await r.json()) as {
      data?: { Page?: { pageInfo?: { hasNextPage?: boolean }; airingSchedules?: AniListAiring[] } }
    }
    emisiones.push(...(json.data?.Page?.airingSchedules ?? []))
    if (!json.data?.Page?.pageInfo?.hasNextPage) break
  }

  const vistos = new Set<number>()
  return emisiones
    .filter(
      ({ media }) =>
        !media.isAdult &&
        media.countryOfOrigin === 'JP' &&
        FORMATOS_VALIDOS.has(media.format ?? '') &&
        !!media.coverImage.large
    )
    .sort((a, b) => (b.media.popularity ?? 0) - (a.media.popularity ?? 0))
    .filter(({ media }) => (vistos.has(media.id) ? false : (vistos.add(media.id), true)))
    .slice(0, 25)
    .map(({ airingAt, episode, media }) => ({
      mal_id: media.idMal ?? media.id,
      title: media.title.english || media.title.romaji || '',
      images: { jpg: { image_url: media.coverImage.large as string } },
      score: media.averageScore != null ? media.averageScore / 10 : null,
      broadcast: { day, time: horaJST(airingAt), timezone: 'Asia/Tokyo' },
      genres: media.genres.slice(0, 3).map((name) => ({ name })),
      synopsis: (media.description ?? '').replace(/<[^>]+>/g, '').trim(),
      episode,
    }))
}
