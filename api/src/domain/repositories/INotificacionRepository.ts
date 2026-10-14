export interface NotificacionEntity {
  id: string
  usuarioId: string
  tipo:
    | 'nuevo_seguidor'
    | 'like_resena'
    | 'like_publicacion'
    | 'comentario_publicacion'
    | 'actividad_seguido'
    | 'nuevo_episodio'
    | 'estreno_anime'
  actorId?: string | null
  referenciaId?: string | null
  contenido?: string | null
  mensaje?: string | null
  leida: boolean
  creadoEn: Date
  actor?: {
    username: string
    nombreDisplay?: string | null
    avatarUrl?: string | null
  } | null
}

export interface NotificacionCreateDTO {
  data: Omit<NotificacionEntity, 'id' | 'creadoEn'>
}

export interface INotificacionRepository {
  listar(usuarioId: string, blockedIds?: string[]): Promise<NotificacionEntity[]>
  marcarTodasLeidas(usuarioId: string): Promise<void>
  marcarLeida(id: string, usuarioId: string): Promise<void>
  create(args: NotificacionCreateDTO): Promise<NotificacionEntity>
}
