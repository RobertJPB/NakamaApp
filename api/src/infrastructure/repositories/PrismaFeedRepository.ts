import { prisma } from '../database/prisma/client'
import { IFeedRepository } from '../../domain/repositories/IFeedRepository'
import { DomainError } from '../../domain/errors/DomainError'
import { SocketServer } from '../websocket/SocketServer'
import { asegurarSinBloqueo } from './bloqueoUtil'

export class PrismaFeedRepository implements IFeedRepository {
  async crearPublicacion(dto: {
    usuarioId: string
    contenido?: string
    tema?: string
    soloAmigos?: boolean
    tipo?: string
    opciones?: string[]
    imagenUrl?: string
  }): Promise<Record<string, any>> {
    const nuevaPub = await prisma.publicacion.create({
      data: {
        usuarioId: dto.usuarioId,
        contenido: dto.contenido,
        tema: dto.tema,
        soloAmigos: Boolean(dto.soloAmigos),
        tipo: (dto.tipo || 'texto') as any,
        imagenUrl: dto.imagenUrl,
        opciones:
          dto.tipo === 'encuesta' && dto.opciones && dto.opciones.length > 0
            ? {
                create: dto.opciones.map((opt: string) => ({ texto: opt })),
              }
            : undefined,
      },
      include: { usuario: true, opciones: true },
    })
    await prisma.feed.create({
      data: {
        usuarioId: dto.usuarioId,
        tipo: 'publicacion',
        referenciaId: nuevaPub.id,
        actorId: dto.usuarioId,
      },
    })
    return nuevaPub
  }

  async eliminarPublicacion(id: string, usuarioId: string): Promise<void> {
    const pub = await prisma.publicacion.findUnique({ where: { id } })
    if (!pub) throw new DomainError('No encontrado', 404)
    if (pub.usuarioId !== usuarioId) throw new DomainError('No autorizado', 403)

    await prisma.publicacion.delete({ where: { id } })
    await prisma.feed.deleteMany({ where: { tipo: 'publicacion', referenciaId: id } })
  }

  async eliminarFeedResena(referenciaId: string, usuarioId: string): Promise<void> {
    await prisma.feed.deleteMany({ where: { tipo: 'resena', referenciaId, usuarioId } })
  }

  async toggleLike(id: string, usuarioId: string): Promise<{ accion: 'liked' | 'unliked' }> {
    try {
      const [_, pub] = await prisma.$transaction([
        prisma.reaccionPublicacion.create({ data: { usuarioId, publicacionId: id } }),
        prisma.publicacion.update({
          where: { id },
          data: { totalLikes: { increment: 1 } },
        }),
      ])
      if (pub.usuarioId !== usuarioId) {
        const noti = await prisma.notificacion.create({
          data: {
            usuarioId: pub.usuarioId,
            tipo: 'like_resena',
            actorId: usuarioId,
            referenciaId: pub.id,
            mensaje: 'Le dio me gusta a tu publicación.',
          },
          include: { actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } } },
        })
        try {
          SocketServer.getInstance().emitToUser(pub.usuarioId, 'nueva_notificacion', noti)
        } catch {
          /* ignorar si el socket server no está inicializado */
        }
      }
      return { accion: 'liked' }
    } catch (e: any) {
      if (e.code === 'P2002') {
        try {
          await prisma.$transaction([
            prisma.reaccionPublicacion.delete({
              where: { usuarioId_publicacionId: { usuarioId, publicacionId: id } },
            }),
            prisma.publicacion.update({
              where: { id },
              data: { totalLikes: { decrement: 1 } },
            }),
          ])
          return { accion: 'unliked' }
        } catch (err: any) {
          if (err.code === 'P2025') return { accion: 'unliked' }
          throw err
        }
      }
      throw e
    }
  }

  async obtenerComentarios(
    tipo: string,
    id: string,
    blockedIds: string[] = []
  ): Promise<Record<string, any>[]> {
    const filter =
      tipo === 'resena'
        ? { resenaId: id, usuarioId: { notIn: blockedIds } }
        : { publicacionId: id, usuarioId: { notIn: blockedIds } }
    return prisma.comentario.findMany({
      where: filter,
      include: {
        usuario: { select: { id: true, nombreDisplay: true, username: true, avatarUrl: true } },
      },
      orderBy: { creadoEn: 'asc' },
    })
  }

  async crearComentario(dto: {
    tipo: string
    id: string
    usuarioId: string
    contenido: string
    padreId?: string
  }): Promise<Record<string, any>> {
    const objetivo =
      dto.tipo === 'resena'
        ? await prisma.resena.findUnique({ where: { id: dto.id }, select: { usuarioId: true } })
        : await prisma.publicacion.findUnique({
            where: { id: dto.id },
            select: { usuarioId: true },
          })
    if (!objetivo) throw new DomainError('No encontrado', 404)
    await asegurarSinBloqueo(dto.usuarioId, objetivo.usuarioId)

    const data = {
      usuarioId: dto.usuarioId,
      contenido: dto.contenido,
      padreId: dto.padreId || null,
      ...(dto.tipo === 'resena' ? { resenaId: dto.id } : { publicacionId: dto.id }),
    }
    let nuevo, resena, pub

    if (dto.tipo === 'resena') {
      ;[nuevo, resena] = await prisma.$transaction([
        prisma.comentario.create({
          data,
          include: {
            usuario: { select: { id: true, nombreDisplay: true, username: true, avatarUrl: true } },
          },
        }),
        prisma.resena.update({
          where: { id: dto.id },
          data: { totalComentarios: { increment: 1 } },
        }),
      ])
      if (resena.usuarioId !== dto.usuarioId) {
        const noti = await prisma.notificacion.create({
          data: {
            usuarioId: resena.usuarioId,
            tipo: 'comentario_publicacion',
            actorId: dto.usuarioId,
            referenciaId: resena.id,
            mensaje: 'Comentó en tu reseña.',
          },
          include: { actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } } },
        })
        try {
          SocketServer.getInstance().emitToUser(resena.usuarioId, 'nueva_notificacion', noti)
        } catch {
          /* ignorar */
        }
      }
    } else {
      ;[nuevo, pub] = await prisma.$transaction([
        prisma.comentario.create({
          data,
          include: {
            usuario: { select: { id: true, nombreDisplay: true, username: true, avatarUrl: true } },
          },
        }),
        prisma.publicacion.update({
          where: { id: dto.id },
          data: { totalComentarios: { increment: 1 } },
        }),
      ])
      if (pub.usuarioId !== dto.usuarioId) {
        const noti = await prisma.notificacion.create({
          data: {
            usuarioId: pub.usuarioId,
            tipo: 'comentario_publicacion',
            actorId: dto.usuarioId,
            referenciaId: pub.id,
            mensaje: 'Comentó en tu publicación.',
          },
          include: { actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } } },
        })
        try {
          SocketServer.getInstance().emitToUser(pub.usuarioId, 'nueva_notificacion', noti)
        } catch {
          /* ignorar */
        }
      }
    }
    return nuevo
  }

  async eliminarComentario(
    tipo: string,
    id: string,
    comentarioId: string,
    usuarioId: string
  ): Promise<void> {
    const comentario = await prisma.comentario.findUnique({ where: { id: comentarioId } })
    if (!comentario) throw new DomainError('No encontrado', 404)
    if (comentario.usuarioId !== usuarioId) throw new DomainError('No autorizado', 403)
    if (tipo === 'resena') {
      await prisma.$transaction([
        prisma.comentario.delete({ where: { id: comentarioId } }),
        prisma.resena.update({ where: { id }, data: { totalComentarios: { decrement: 1 } } }),
      ])
    } else {
      await prisma.$transaction([
        prisma.comentario.delete({ where: { id: comentarioId } }),
        prisma.publicacion.update({
          where: { id },
          data: { totalComentarios: { decrement: 1 } },
        }),
      ])
    }
  }

  async obtenerComentariosPaginados(
    tipo: string,
    id: string,
    cursor: string | null,
    limit: number,
    blockedIds: string[] = []
  ): Promise<{ comentarios: any[]; total: number; hasMore: boolean; nextCursor: string | null }> {
    const filter =
      tipo === 'resena'
        ? { resenaId: id, usuarioId: { notIn: blockedIds } }
        : { publicacionId: id, usuarioId: { notIn: blockedIds } }

    const [comentarios, total] = await prisma.$transaction([
      prisma.comentario.findMany({
        where: filter,
        include: {
          usuario: { select: { id: true, nombreDisplay: true, username: true, avatarUrl: true } },
        },
        orderBy: { creadoEn: 'asc' },
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        take: limit,
      }),
      prisma.comentario.count({ where: filter }),
    ])

    const hasMore = comentarios.length === limit
    const nextCursor = hasMore ? comentarios[comentarios.length - 1].id : null

    return { comentarios, total, hasMore, nextCursor }
  }
}
