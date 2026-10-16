import { INotificacionRepository } from '../../../domain/repositories/INotificacionRepository'
import { SocketServer } from '../../websocket/SocketServer'
import {
  ResenaLikeadaEvent,
  PublicacionLikeadaEvent,
  ComentarioCreadoEvent,
  UsuarioSeguidoEvent,
} from '../../../domain/events/DomainEvents'
import { logger } from '../../../config/logger'

export class NotificationEventHandler {
  constructor(private readonly notificacionRepo: INotificacionRepository) {}

  async handleResenaLikeada(event: ResenaLikeadaEvent): Promise<void> {
    if (event.autorId === event.usuarioId) return
    try {
      const noti = await this.notificacionRepo.create({
        data: {
          usuarioId: event.autorId,
          tipo: 'like_resena',
          actorId: event.usuarioId,
          referenciaId: event.resenaId,
          mensaje: 'Le dio me gusta a tu reseña.',
          leida: false,
        },
      })
      SocketServer.emitToUserSafe(event.autorId, 'nueva_notificacion', noti)
    } catch (err) {
      logger.error(
        { err, event },
        '[NotificationEventHandler] Error creando notificacion like_resena'
      )
    }
  }

  async handlePublicacionLikeada(event: PublicacionLikeadaEvent): Promise<void> {
    if (event.autorId === event.usuarioId) return
    try {
      const noti = await this.notificacionRepo.create({
        data: {
          usuarioId: event.autorId,
          tipo: 'like_publicacion',
          actorId: event.usuarioId,
          referenciaId: event.publicacionId,
          mensaje: 'Le dio me gusta a tu publicación.',
          leida: false,
        },
      })
      SocketServer.emitToUserSafe(event.autorId, 'nueva_notificacion', noti)
    } catch (err) {
      logger.error(
        { err, event },
        '[NotificationEventHandler] Error creando notificacion like_publicacion'
      )
    }
  }

  async handleComentarioCreado(event: ComentarioCreadoEvent): Promise<void> {
    if (event.autorId === event.usuarioId) return
    try {
      const mensaje =
        event.tipo === 'resena' ? 'Comentó en tu reseña.' : 'Comentó en tu publicación.'
      const noti = await this.notificacionRepo.create({
        data: {
          usuarioId: event.autorId,
          tipo: 'comentario_publicacion',
          actorId: event.usuarioId,
          referenciaId: event.referenciaId,
          mensaje,
          leida: false,
        },
      })
      SocketServer.emitToUserSafe(event.autorId, 'nueva_notificacion', noti)
    } catch (err) {
      logger.error(
        { err, event },
        '[NotificationEventHandler] Error creando notificacion comentario'
      )
    }
  }

  async handleUsuarioSeguido(event: UsuarioSeguidoEvent): Promise<void> {
    if (event.seguidoId === event.seguidorId) return
    try {
      const noti = await this.notificacionRepo.create({
        data: {
          usuarioId: event.seguidoId,
          tipo: 'nuevo_seguidor',
          actorId: event.seguidorId,
          mensaje: 'Ha comenzado a seguirte',
          leida: false,
        },
      })
      SocketServer.emitToUserSafe(event.seguidoId, 'nueva_notificacion', noti)
    } catch (err) {
      logger.error(
        { err, event },
        '[NotificationEventHandler] Error creando notificacion nuevo_seguidor'
      )
    }
  }
}
