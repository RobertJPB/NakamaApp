import { prisma } from '../database/prisma/client'
import { INotificacionRepository } from '../../domain/repositories/INotificacionRepository'
import { Notificacion, Prisma } from '@prisma/client'

export class PrismaNotificacionRepository implements INotificacionRepository {
  async listar(usuarioId: string, blockedIds: string[] = []): Promise<Notificacion[]> {
    return prisma.notificacion.findMany({
      where: { 
        usuarioId,
        actorId: { notIn: blockedIds }
      },
      orderBy: { creadoEn: 'desc' },
      take: 30,
      include: {
        actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } },
      },
    })
  }

  async marcarTodasLeidas(usuarioId: string): Promise<void> {
    await prisma.notificacion.updateMany({
      where: { usuarioId, leida: false },
      data: { leida: true },
    })
  }

  async marcarLeida(id: string, usuarioId: string): Promise<void> {
    await prisma.notificacion.updateMany({
      where: { id, usuarioId },
      data: { leida: true },
    })
  }

  async create(args: Prisma.NotificacionCreateArgs): Promise<Notificacion> {
    return prisma.notificacion.create(args)
  }
}
