import { Notificacion, Prisma } from '@prisma/client'

export interface INotificacionRepository {
  listar(usuarioId: string, blockedIds?: string[]): Promise<Notificacion[]>
  marcarTodasLeidas(usuarioId: string): Promise<void>
  marcarLeida(id: string, usuarioId: string): Promise<void>
  create(args: Prisma.NotificacionCreateArgs): Promise<Notificacion>
}
