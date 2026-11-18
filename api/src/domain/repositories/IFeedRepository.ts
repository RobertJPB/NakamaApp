export interface IFeedRepository {
  crearPublicacion(dto: {
    usuarioId: string
    contenido?: string
    tema?: string
    soloAmigos?: boolean
    tipo?: string
    opciones?: string[]
    imagenUrl?: string
  }): Promise<Record<string, unknown>>
  eliminarPublicacion(id: string, usuarioId: string): Promise<void>
  eliminarFeedResena(referenciaId: string, usuarioId: string): Promise<void>
  toggleLike(
    id: string,
    usuarioId: string
  ): Promise<{ accion: 'liked' | 'unliked'; autorId?: string }>
  obtenerComentarios(
    tipo: string,
    id: string,
    blockedIds?: string[]
  ): Promise<Record<string, unknown>[]>
  crearComentario(dto: {
    tipo: string
    id: string
    usuarioId: string
    contenido: string
    padreId?: string
  }): Promise<Record<string, unknown>>
  eliminarComentario(
    tipo: string,
    id: string,
    comentarioId: string,
    usuarioId: string
  ): Promise<void>
  /** Da o quita "me gusta" a un comentario del elemento `tipo`/`id`. */
  toggleLikeComentario(
    tipo: string,
    id: string,
    comentarioId: string,
    usuarioId: string
  ): Promise<{ accion: 'liked' | 'unliked'; totalLikes: number }>
  obtenerComentariosPaginados(
    tipo: string,
    id: string,
    cursor: string | null,
    limit: number,
    blockedIds?: string[]
  ): Promise<{ comentarios: unknown[]; total: number; hasMore: boolean; nextCursor: string | null }>
}
