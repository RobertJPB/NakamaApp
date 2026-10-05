export type TipoComunidad = 'anime' | 'genero' | 'temporada'
export type RolMiembro = 'admin' | 'moderador' | 'miembro'

export interface Comunidad {
  id: string
  nombre: string
  descripcion?: string
  imagenUrl?: string
  bannerUrl?: string
  tipo: TipoComunidad
  referenciaId?: string
  esOficial: boolean
  esPrivada?: boolean
  totalMiembros: number
  creadoPor?: string
  creadoEn: Date | string
  miembrosAvatares?: string[]
}

export interface PublicacionComunidad {
  id: string
  comunidadId: string
  usuarioId: string
  contenido: string
  creadoEn: Date | string
  totalLikes: number
  totalComentarios: number
  usuario?: {
    username: string
    nombreDisplay: string
    avatarUrl?: string
  }
}
