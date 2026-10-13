import { prisma } from '../../database/prisma/client'
import { SocketServer } from '../../websocket/SocketServer'
import {
  ResenaLikeadaEvent,
  PublicacionLikeadaEvent,
  ComentarioCreadoEvent,
  UsuarioSeguidoEvent,
} from '../../../domain/events/DomainEvents'
import { logger } from '../../../config/logger'

export class NotificationEventHandler {
  static async handleResenaLikeada(event: ResenaLikeadaEvent): Promise<void> {
    if (event.autorId === event.usuarioId) return
    try {
      const noti = await prisma.notificacion.create({
        data: {
          usuarioId: event.autorId,
          tipo: 'like_resena',
          actorId: event.usuarioId,
          referenciaId: event.resenaId,
          mensaje: 'Le dio me gusta a tu reseña.',
        },
        include: { actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } } },
      })
      SocketServer.emitToUserSafe(event.autorId, 'nueva_notificacion', noti)
    } catch (err) {
      logger.error({ err, event }, '[NotificationEventHandler] Error creando notificacion like_resena')
    }
  }

  static async handlePublicacionLikeada(event: PublicacionLikeadaEvent): Promise<void> {
    if (event.autorId === event.usuarioId) return
    try {
      const noti = await prisma.notificacion.create({
        data: {
          usuarioId: event.autorId,
          tipo: 'like_resena',
          actorId: event.usuarioId,
          referenciaId: event.publicacionId,
          mensaje: 'Le dio me gusta a tu publicación.',
        },
        include: { actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } } },
      })
      SocketServer.emitToUserSafe(event.autorId, 'nueva_notificacion', noti)
    } catch (err) {
      logger.error({ err, event }, '[NotificationEventHandler] Error creando notificacion publicacion_like')
    }
  }

  static async handleComentarioCreado(event: ComentarioCreadoEvent): Promise<void> {
    if (event.autorId === event.usuarioId) return
    try {
      const mensaje = event.tipo === 'resena' ? 'Comentó en tu reseña.' : 'Comentó en tu publicación.'
      const noti = await prisma.notificacion.create({
        data: {
          usuarioId: event.autorId,
          tipo: 'comentario_publicacion',
          actorId: event.usuarioId,
          referenciaId: event.referenciaId,
          mensaje,
        },
        include: { actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } } },
      })
      SocketServer.emitToUserSafe(event.autorId, 'nueva_notificacion', noti)
    } catch (err) {
      logger.error({ err, event }, '[NotificationEventHandler] Error creando notificacion comentario')
    }
  }

  static async handleUsuarioSeguido(event: UsuarioSeguidoEvent): Promise<void> {
    if (event.seguidoId === event.seguidorId) return
    try {
      const noti = await prisma.notificacion.create({
        data: {
          usuarioId: event.seguidoId,
          tipo: 'nuevo_seguidor',
          actorId: event.seguidorId,
          mensaje: 'Ha comenzado a seguirte',
        },
        include: { actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } } },
      })
      SocketServer.emitToUserSafe(event.seguidoId, 'nueva_notificacion', noti)
    } catch (err) {
      logger.error({ err, event }, '[NotificationEventHandler] Error creando notificacion nuevo_seguidor')
    }
  }
}
