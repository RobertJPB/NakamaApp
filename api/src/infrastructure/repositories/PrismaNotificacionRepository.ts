import { prisma } from '../database/prisma/client'
import {
  INotificacionRepository,
  NotificacionEntity,
  NotificacionCreateDTO,
} from '../../domain/repositories/INotificacionRepository'

export class PrismaNotificacionRepository implements INotificacionRepository {
  async listar(usuarioId: string, blockedIds: string[] = []): Promise<NotificacionEntity[]> {
    const rows = await prisma.notificacion.findMany({
      where: {
        usuarioId,
        actorId: { notIn: blockedIds },
      },
      orderBy: { creadoEn: 'desc' },
      take: 30,
      include: {
        actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } },
      },
    })
    return rows.map((r) => ({
      ...r,
      contenido: r.mensaje,
    })) as NotificacionEntity[]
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

  async create(args: NotificacionCreateDTO): Promise<NotificacionEntity> {
    const mensaje = args.data.mensaje ?? args.data.contenido ?? null
    const raw = await prisma.notificacion.create({
      data: {
        usuarioId: args.data.usuarioId,
        tipo: args.data.tipo,
        actorId: args.data.actorId ?? null,
        referenciaId: args.data.referenciaId ?? null,
        mensaje,
        leida: args.data.leida ?? false,
      },
      include: {
        actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } },
      },
    })
    return {
      ...raw,
      contenido: raw.mensaje,
    } as NotificacionEntity
  }
}
