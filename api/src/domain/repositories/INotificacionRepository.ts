export interface NotificacionEntity {
  id: string
  usuarioId: string
  tipo: string
  actorId?: string | null
  referenciaId?: string | null
  contenido?: string | null
  leida: boolean
  creadoEn: Date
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
