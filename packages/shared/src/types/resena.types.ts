export interface Resena {
  id: string
  usuarioId: string
  animeId: string
  calificacion: number
  contenido?: string
  contieneSpoiler: boolean
  esPublica: boolean
  totalLikes: number
  fechaVisto?: Date | string
  etiquetas?: string[]
  creadoEn: Date | string
  editadoEn?: Date | string
}

/** Resumen del usuario que aparece en tarjetas de reseña */
export interface ResenaUsuarioResumen {
  id?: string
  username: string
  nombreDisplay?: string
  avatarUrl?: string
  marcoUrl?: string
  logroDestacado?: {
    id?: string
    nombre: string
    descripcion?: string
    icono?: string
    imagenUrl?: string
  }
}

/** Resumen del anime que aparece en tarjetas de reseña */
export interface ResenaAnimeResumen {
  id?: string
  externalId?: string
  titulo: string
  imagenUrl?: string
}

/** DTO completo para tarjetas en feed, perfil, etc. */
export interface ResenaCardDTO extends Resena {
  usuario?: ResenaUsuarioResumen
  anime?: ResenaAnimeResumen
  hasLiked: boolean
  totalComentarios: number
  comentarios?: ResenaComentario[]
}

export interface ResenaComentario {
  id: string
  contenido: string
  creadoEn: string
  usuario?: {
    id: string
    username: string
    avatarUrl?: string
  }
}
