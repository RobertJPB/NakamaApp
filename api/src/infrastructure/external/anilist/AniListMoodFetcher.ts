// Listas temáticas por estado de ánimo (al estilo de las playlists de Spotify).
// Los animes se eligen a mano por su id de MyAnimeList; portada, título, nota y año se piden a AniList.
// La app identifica los animes por su id de Kitsu, así que cada uno se traduce con KITSU_POR_MAL
// (obtenido de los mappings de Kitsu: /api/edge/mappings?filter[externalSite]=myanimelist/anime).

const ANILIST_URL = 'https://graphql.anilist.co'

interface DefinicionMood {
  id: string
  nombre: string
  descripcion: string
  colores: [string, string]
  malIds: number[]
}

const KITSU_POR_MAL: Record<number, string> = {
  1: '1',
  19: '10',
  170: '148',
  263: '238',
  323: '290',
  339: '306',
  437: '400',
  457: '419',
  477: '439',
  578: '534',
  777: '695',
  877: '777',
  918: '818',
  934: '831',
  1535: '1376',
  1575: '1415',
  2001: '1801',
  2167: '1962',
  2246: '2035',
  4081: '3453',
  4181: '3505',
  4224: '3532',
  5114: '3936',
  5680: '4240',
  6045: '4397',
  6547: '4604',
  7724: '5098',
  9253: '5646',
  9989: '5981',
  10165: '6062',
  11061: '6448',
  11111: '6462',
  11771: '6595',
  11843: '6616',
  12355: '6711',
  13601: '7000',
  16498: '7442',
  16918: '7553',
  17549: '7711',
  18507: '7664',
  20583: '8133',
  21995: '8246',
  22135: '8262',
  22319: '8271',
  22535: '8147',
  22789: '8026',
  23273: '8403',
  27775: '9538',
  28851: '10028',
  30276: '10740',
  30831: '10941',
  31043: '11110',
  31376: '11317',
  32182: '11578',
  32281: '11614',
  32995: '11999',
  33255: '12127',
  33352: '12230',
  34599: '13273',
  34798: '13480',
  34822: '13234',
  35120: '13230',
  35968: '13660',
  36124: '13717',
  37105: '14190',
  37171: '41149',
  37521: '41084',
  37779: '41312',
  37965: '41372',
  37999: '41373',
  38000: '41370',
  38680: '41995',
  40748: '42765',
  42897: '43545',
  44511: '43806',
  48736: '44382',
  49052: '44629',
  49596: '44973',
  50265: '45398',
  52991: '46474',
  32729: '11844',
  35851: '13612',
  10408: '6169',
  36098: '13723',
  101: '7660',
  36296: '14018',
  18139: '7761',
  853: '755',
  15809: '7314',
  3702: '3202',
  10087: '6028',
  18679: '7712',
  37520: '41083',
  38671: '42068',
  205: '181',
  12815: '6821',
  1852: '1669',
  32828: '11870',
  486: '447',
  10162: '6060',
  30: '21',
  3002: '2713',
  10620: '6266',
  28223: '9969',
  35507: '13503',
  2034: '1833',
  35860: '13635',
  17895: '7708',
  41389: '43034',
  48926: '44551',
  10800: '6355',
  34636: '13068',
  36563: '13949',
  18689: '7699',
  15: '6',
  226: '201',
  228: '203',
  6880: '4765',
  48483: '44185',
  15037: '7199',
}

export const MOODS: DefinicionMood[] = [
  {
    id: 'para-llorar',
    nombre: 'Para llorar a gusto',
    descripcion: 'Historias que te rompen el corazón y te lo devuelven entero.',
    colores: ['#3a6ea5', '#1b2a4a'],
    malIds: [
      4181, 23273, 9989, 33352, 28851, 27775, 32281, 578, 6547, 12355, 32729, 35851, 10408, 36098,
      101,
    ],
  },
  {
    id: 'para-reir',
    nombre: '¡Risas aseguradas!',
    descripcion: 'Comedias para cuando necesitas desconectar y reírte en voz alta.',
    colores: ['#f7b733', '#fc4a1a'],
    malIds: [
      918, 37999, 33255, 37105, 10165, 30276, 30831, 50265, 11843, 37171, 36296, 18139, 853, 15809,
      3702,
    ],
  },
  {
    id: 'adrenalina',
    nombre: 'Adrenalina pura',
    descripcion: 'Combates épicos y acción sin descanso de principio a fin.',
    colores: ['#e52d27', '#4a0d0d'],
    malIds: [
      16498, 40748, 38000, 5114, 11061, 32182, 44511, 1, 37521, 2001, 10087, 18679, 37520, 38671,
      205,
    ],
  },
  {
    id: 'relax',
    nombre: 'De chill',
    descripcion: 'Anime tranquilo y acogedor para un domingo con manta y té.',
    colores: ['#56ab2f', '#1e4d2b'],
    malIds: [
      34798, 17549, 457, 22789, 4081, 477, 52991, 31376, 16918, 5680, 12815, 1852, 32828, 486,
      10162,
    ],
  },
  {
    id: 'mente-retorcida',
    nombre: 'Psicológicos',
    descripcion: 'Thrillers psicológicos y misterios que no te dejarán dormir.',
    colores: ['#6a3093', '#1a0b2e'],
    malIds: [
      1535, 9253, 19, 323, 437, 37779, 13601, 31043, 339, 1575, 30, 3002, 10620, 28223, 35507,
    ],
  },
  {
    id: 'corazon-acelerado',
    nombre: 'Corazón acelerado',
    descripcion: 'Romances que te harán suspirar y gritarle a la pantalla.',
    colores: ['#ee6fa0', '#7a1f4b'],
    malIds: [
      4224, 42897, 38680, 877, 6045, 34822, 21995, 48736, 35968, 2167, 2034, 35860, 17895, 41389,
      48926,
    ],
  },
  {
    id: 'motivacion',
    nombre: '¡Motivación al máximo!',
    descripcion: 'Deportes y superación personal para venirte arriba.',
    colores: ['#f09819', '#8a3b0b'],
    malIds: [
      20583, 11771, 263, 49596, 22135, 37965, 32995, 170, 18507, 49052, 10800, 34636, 36563, 18689,
      15,
    ],
  },
  {
    id: 'noche-de-terror',
    nombre: 'Noche de terror...',
    descripcion: 'Horror, gore y escalofríos para ver con la luz apagada.',
    colores: ['#434343', '#0a0a0a'],
    malIds: [
      11111, 22535, 7724, 934, 22319, 36124, 35120, 777, 34599, 2246, 226, 228, 6880, 48483, 15037,
    ],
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
      const kitsuId = m.idMal ? KITSU_POR_MAL[m.idMal] : undefined
      if (!m.idMal || !kitsuId || !m.coverImage.large) continue
      porId.set(m.idMal, {
        externalId: kitsuId,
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
