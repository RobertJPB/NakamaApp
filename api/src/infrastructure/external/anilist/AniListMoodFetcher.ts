// Listas temáticas por estado de ánimo (al estilo de las playlists de Spotify).
// Los animes se eligen a mano por su id de MyAnimeList; portada, título, nota y año se piden a AniList.

const ANILIST_URL = 'https://graphql.anilist.co'

interface DefinicionMood {
  id: string
  nombre: string
  descripcion: string
  colores: [string, string]
  malIds: number[]
}

export const MOODS: DefinicionMood[] = [
  {
    id: 'para-llorar',
    nombre: 'Para llorar a gusto',
    descripcion: 'Historias que te rompen el corazón y te lo devuelven entero.',
    colores: ['#3a6ea5', '#1b2a4a'],
    malIds: [4181, 23273, 9989, 33352, 28851, 27775, 32281, 578, 6547, 12355],
  },
  {
    id: 'para-reir',
    nombre: 'Risas aseguradas',
    descripcion: 'Comedias para cuando necesitas desconectar y reírte en voz alta.',
    colores: ['#f7b733', '#fc4a1a'],
    malIds: [918, 37999, 33255, 37105, 10165, 30276, 30831, 50265, 11843, 37171],
  },
  {
    id: 'adrenalina',
    nombre: 'Adrenalina pura',
    descripcion: 'Combates épicos y acción sin descanso de principio a fin.',
    colores: ['#e52d27', '#4a0d0d'],
    malIds: [16498, 40748, 38000, 5114, 11061, 32182, 44511, 1, 37521, 2001],
  },
  {
    id: 'relax',
    nombre: 'Modo relax',
    descripcion: 'Anime tranquilo y acogedor para un domingo con manta y té.',
    colores: ['#56ab2f', '#1e4d2b'],
    malIds: [34798, 17549, 457, 22789, 4081, 477, 52991, 31376, 16918, 5680],
  },
  {
    id: 'mente-retorcida',
    nombre: 'Mente retorcida',
    descripcion: 'Thrillers psicológicos y misterios que no te dejarán dormir.',
    colores: ['#6a3093', '#1a0b2e'],
    malIds: [1535, 9253, 19, 323, 437, 37779, 13601, 31043, 339, 1575],
  },
  {
    id: 'corazon-acelerado',
    nombre: 'Corazón acelerado',
    descripcion: 'Romances que te harán suspirar y gritarle a la pantalla.',
    colores: ['#ee6fa0', '#7a1f4b'],
    malIds: [4224, 42897, 38680, 877, 6045, 34822, 21995, 48736, 35968, 2167],
  },
  {
    id: 'motivacion',
    nombre: 'Motivación al máximo',
    descripcion: 'Deportes y superación personal para venirte arriba.',
    colores: ['#f09819', '#8a3b0b'],
    malIds: [20583, 11771, 263, 49596, 22135, 37965, 32995, 170, 18507, 49052],
  },
  {
    id: 'noche-de-terror',
    nombre: 'Noche de terror',
    descripcion: 'Horror, gore y escalofríos para ver con la luz apagada.',
    colores: ['#434343', '#0a0a0a'],
    malIds: [11111, 22535, 7724, 934, 22319, 36124, 35120, 777, 34599, 2246],
  },
]

const QUERY = `
  query ($ids: [Int], $pagina: Int) {
    Page(page: $pagina, perPage: 50) {
      pageInfo { hasNextPage }
      media(idMal_in: $ids, type: ANIME) {
        idMal
        title { romaji english }
        coverImage { large }
        averageScore
        seasonYear
      }
    }
  }
`

interface AniListMedia {
  idMal: number | null
  title: { romaji: string | null; english: string | null }
  coverImage: { large: string | null }
  averageScore: number | null
  seasonYear: number | null
}

export interface AnimeMood {
  externalId: string
  titulo: string
  imagenUrl: string
  calificacionPromedio: number | null
  anio: number | null
}

export interface ListaMood {
  id: string
  nombre: string
  descripcion: string
  colores: [string, string]
  animes: AnimeMood[]
}

export async function obtenerListasMood(): Promise<ListaMood[]> {
  const ids = MOODS.flatMap((m) => m.malIds)
  const porId = new Map<number, AnimeMood>()

  for (let pagina = 1; pagina <= 3; pagina++) {
    const r = await fetch(ANILIST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: QUERY, variables: { ids, pagina } }),
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) throw new Error(`AniList HTTP ${r.status}`)
    const json = (await r.json()) as {
      data?: { Page?: { pageInfo?: { hasNextPage?: boolean }; media?: AniListMedia[] } }
    }
    for (const m of json.data?.Page?.media ?? []) {
      if (!m.idMal || !m.coverImage.large) continue
      porId.set(m.idMal, {
        externalId: String(m.idMal),
        titulo: m.title.english || m.title.romaji || '',
        imagenUrl: m.coverImage.large,
        calificacionPromedio: m.averageScore != null ? m.averageScore / 10 : null,
        anio: m.seasonYear,
      })
    }
    if (!json.data?.Page?.pageInfo?.hasNextPage) break
  }

  // Se conserva el orden elegido a mano dentro de cada lista
  return MOODS.map(({ malIds, ...mood }) => ({
    ...mood,
    animes: malIds.map((id) => porId.get(id)).filter((a): a is AnimeMood => !!a),
  }))
}
