import { Comunidad } from './comunidad.types'

export interface FeedOpcionEncuesta {
  id: string
  texto: string
  votos: number
  imagenUrl?: string
  votosUsuarios?: { usuarioId: string }[]
}

export interface FeedComentario {
  id: string
  contenido: string
  creadoEn: string
  usuario?: {
    id: string
    username: string
    nombreDisplay: string
    avatarUrl?: string
    logroDestacado?: {
      id?: string
      nombre?: string
      icono?: string
    }
  }
}

export interface FeedItemDTO {
  id: string
  tipo: 'resena' | 'resena_personaje' | 'publicacion' | 'encuesta' | string
  contenido?: string
  titulo?: string
  imagenUrl?: string
  creadoEn: string
  totalLikes: number
  totalComentarios: number
  hasLiked?: boolean
  comentarios?: FeedComentario[]
  opciones?: FeedOpcionEncuesta[]
  
  resena?: {
    contieneSpoiler?: boolean
    calificacion?: number
    anime?: {
      titulo: string
      imagenUrl?: string
    }
  }

  resenaPersonaje?: {
    contieneSpoiler?: boolean
    contenido?: string
    calificacion?: number
    personajeNombre?: string
    personajeImagen?: string
  }

  usuario?: {
    id: string
    username: string
    nombreDisplay: string
    avatarUrl?: string
    logroDestacado?: {
      id?: string
      nombre?: string
      icono?: string
    }
  }

  comunidadId?: string
  comunidad?: Partial<Comunidad>
}
