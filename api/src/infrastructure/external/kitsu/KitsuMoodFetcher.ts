// Listas temáticas por estado de ánimo (al estilo de las playlists de Spotify).
// Los animes se eligen a mano por su id de Kitsu, la misma fuente que usa el resto de la app;
// título, portada, nota y año se piden a la API de Kitsu.

const KITSU_URL = 'https://kitsu.io/api/edge/anime'
const POR_PAGINA = 20 // máximo que admite filter[id] por petición

interface DefinicionMood {
  id: string
  nombre: string
  descripcion: string
  colores: [string, string]
  kitsuIds: string[]
}

export const MOODS: DefinicionMood[] = [
  {
    id: 'para-llorar',
    nombre: 'Para llorar a gusto',
    descripcion: 'Historias que te rompen el corazón y te lo devuelven entero.',
    colores: ['#3a6ea5', '#1b2a4a'],
    kitsuIds: [
      '3505', '8403', '5981', '12230', '10028', '9538', '11614', '534', '4604', '6711', '11844',
      '13612', '6169', '13723', '7660',
    ],
  },
  {
    id: 'para-reir',
    nombre: '¡Risas aseguradas!',
    descripcion: 'Comedias para cuando necesitas desconectar y reírte en voz alta.',
    colores: ['#f7b733', '#fc4a1a'],
    kitsuIds: [
      '818', '41373', '12127', '14190', '6062', '10740', '10941', '45398', '6616', '41149', '14018',
      '7761', '755', '7314', '3202',
    ],
  },
  {
    id: 'adrenalina',
    nombre: 'Adrenalina pura',
    descripcion: 'Combates épicos y acción sin descanso de principio a fin.',
    colores: ['#e52d27', '#4a0d0d'],
    kitsuIds: [
      '7442', '42765', '41370', '3936', '6448', '11578', '43806', '1', '41084', '1801', '6028',
      '7712', '41083', '42068', '181',
    ],
  },
  {
    id: 'relax',
    nombre: 'De chill',
    descripcion: 'Anime tranquilo y acogedor para un domingo con manta y té.',
    colores: ['#56ab2f', '#1e4d2b'],
    kitsuIds: [
      '13480', '7711', '419', '8026', '3453', '439', '46474', '11317', '7553', '4240', '6821',
      '1669', '11870', '447', '6060',
    ],
  },
  {
    id: 'mente-retorcida',
    nombre: 'Psicológicos',
    descripcion: 'Thrillers psicológicos y misterios que no te dejarán dormir.',
    colores: ['#6a3093', '#1a0b2e'],
    kitsuIds: [
      '1376', '5646', '10', '290', '400', '41312', '7000', '11110', '306', '1415', '21', '2713',
      '6266', '9969', '13503',
    ],
  },
  {
    id: 'corazon-acelerado',
    nombre: 'Corazón acelerado',
    descripcion: 'Romances que te harán suspirar y gritarle a la pantalla.',
    colores: ['#ee6fa0', '#7a1f4b'],
    kitsuIds: [
      '3532', '43545', '41995', '777', '4397', '13234', '8246', '44382', '13660', '1962', '1833',
      '13635', '7708', '43034', '44551',
    ],
  },
  {
    id: 'motivacion',
    nombre: '¡Motivación al máximo!',
    descripcion: 'Deportes y superación personal para venirte arriba.',
    colores: ['#f09819', '#8a3b0b'],
    kitsuIds: [
      '8133', '6595', '238', '44973', '8262', '41372', '11999', '148', '7664', '44629', '6355',
      '13068', '13949', '7699', '6',
    ],
  },
  {
    id: 'noche-de-terror',
    nombre: 'Noche de terror...',
    descripcion: 'Horror, gore y escalofríos para ver con la luz apagada.',
    colores: ['#434343', '#0a0a0a'],
    kitsuIds: [
      '6462', '8147', '5098', '831', '8271', '13717', '13230', '695', '13273', '2035', '201', '203',
      '4765', '44185', '7199',
    ],
  },
  {
    id: 'isekai',
    nombre: 'Viaje a otro mundo',
    descripcion: 'Isekai para escapar de la rutina y empezar de cero en otro mundo.',
    colores: ['#1fa2a6', '#0b3b3d'],
    kitsuIds: [
      '11209', '42323', '41024', '9965', '7880', '7622', '13593', '6589', '11447', '11794', '9962',
      '42241', '44297', '41463', '11028',
    ],
  },
  {
    id: 'aventura-epica',
    nombre: 'Aventura épica',
    descripcion: 'Viajes largos, mundos enormes y compañeros para toda la vida.',
    colores: ['#c79a5b', '#4a2e12'],
    kitsuIds: [
      '12', '46320', '7129', '4676', '8699', '8648', '1644', '43849', '13209', '199', '2684',
      '1635', '115', '244', '11',
    ],
  },
  {
    id: 'mechas-scifi',
    nombre: 'Mechas y futuro',
    descripcion: 'Robots gigantes, ciberpunk y ciencia ficción de la buena.',
    colores: ['#4f8fd6', '#13233d'],
    kitsuIds: [
      '429', '2346', '13600', '43066', '212', '51', '3113', '11206', '7768', '705', '7910', '296',
      '43248', '43067', '45217',
    ],
  },
  {
    id: 'joyas-de-los-90',
    nombre: 'Joyas de los 90',
    descripcion: 'Los clásicos que marcaron una época y siguen igual de buenos.',
    colores: ['#ff5f6d', '#5b1a2e'],
    kitsuIds: [
      '489', '359', '27', '720', '3', '220', '207', '509', '1129', '224', '186', '132', '24',
      '7726', '403',
    ],
  },
]

interface KitsuAnime {
  id: string
  attributes: {
    canonicalTitle: string | null
    titles: { en?: string | null; en_jp?: string | null } | null
    posterImage: { large?: string | null; medium?: string | null } | null
    averageRating: string | null
    startDate: string | null
  }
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

async function pedirLote(ids: string[]): Promise<KitsuAnime[]> {
  const params = new URLSearchParams({
    'filter[id]': ids.join(','),
    'page[limit]': String(POR_PAGINA),
    'fields[anime]': 'canonicalTitle,titles,posterImage,averageRating,startDate',
  })
  const r = await fetch(`${KITSU_URL}?${params}`, {
    headers: { Accept: 'application/vnd.api+json' },
    signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) throw new Error(`Kitsu HTTP ${r.status}`)
  const json = (await r.json()) as { data?: KitsuAnime[] }
  return json.data ?? []
}

export async function obtenerListasMood(): Promise<ListaMood[]> {
  const ids = [...new Set(MOODS.flatMap((m) => m.kitsuIds))]
  const lotes: string[][] = []
  for (let i = 0; i < ids.length; i += POR_PAGINA) lotes.push(ids.slice(i, i + POR_PAGINA))

  const porId = new Map<string, AnimeMood>()
  for (const anime of (await Promise.all(lotes.map(pedirLote))).flat()) {
    const a = anime.attributes
    const imagenUrl = a.posterImage?.large || a.posterImage?.medium
    if (!imagenUrl) continue
    porId.set(anime.id, {
      externalId: anime.id,
      titulo: a.titles?.en || a.canonicalTitle || a.titles?.en_jp || '',
      imagenUrl,
      calificacionPromedio: a.averageRating ? Math.round(parseFloat(a.averageRating)) / 10 : null,
      anio: a.startDate ? Number(a.startDate.slice(0, 4)) : null,
    })
  }

  // Se conserva el orden elegido a mano dentro de cada lista
  return MOODS.map(({ kitsuIds, ...mood }) => ({
    ...mood,
    animes: kitsuIds.map((id) => porId.get(id)).filter((a): a is AnimeMood => !!a),
  }))
}
