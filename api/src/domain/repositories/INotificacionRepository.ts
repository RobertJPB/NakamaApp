export interface INotificacionRepository {
  listar(usuarioId: string, blockedIds?: string[]): Promise<any[]>
  marcarTodasLeidas(usuarioId: string): Promise<void>
  marcarLeida(id: string, usuarioId: string): Promise<void>
  create(data: any): Promise<any>
}
