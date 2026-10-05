/** Columna / Lista de la biblioteca del usuario */
export interface ColumnaLista {
  id: string
  nombre: string
  descripcion?: string
  imagenUrl?: string
  esPrivada?: boolean
  esGuardada?: boolean
  esColaborativa?: boolean
  propietario?: { id: string; username?: string; avatarUrl?: string }
}

/** Resultado de búsqueda al agregar un anime a la biblioteca */
export interface SearchAnimeResult {
  id?: string
  externalId?: string
  titulo?: string
  title?: { romaji?: string; english?: string }
  imagenUrl?: string
  coverImage?: { large?: string }
  tipo?: string
}

/** Entrada de anime en la biblioteca del usuario */
export interface EntradaBiblioteca {
  id?: string
  animeId?: string
  externalId?: string
  titulo?: string
  imagenUrl?: string
  estados?: string[]
  episodiosVistos?: number
  esFavorito?: boolean
  esPrivada?: boolean
  notasPrivadas?: string
  calificacionPersonal?: number
}

/** Resumen de reseña personal en la biblioteca */
export interface ResenaPersonalResumen {
  calificacion?: number
  anime?: { externalId: string }
  manga?: { externalId: string }
}
