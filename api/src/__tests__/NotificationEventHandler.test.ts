import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NotificationEventHandler } from '../infrastructure/events/handlers/NotificationEventHandler'
import { INotificacionRepository } from '../domain/repositories/INotificacionRepository'
import { SocketServer } from '../infrastructure/websocket/SocketServer'

vi.mock('../infrastructure/websocket/SocketServer', () => ({
  SocketServer: {
    emitToUserSafe: vi.fn(),
  },
}))

describe('NotificationEventHandler', () => {
  let notificacionRepo: INotificacionRepository
  let handler: NotificationEventHandler

  beforeEach(() => {
    vi.clearAllMocks()
    notificacionRepo = {
      listar: vi.fn(),
      marcarTodasLeidas: vi.fn(),
      marcarLeida: vi.fn(),
      create: vi.fn().mockImplementation(async (args) => ({
        id: 'noti-1',
        usuarioId: args.data.usuarioId,
        tipo: args.data.tipo,
        actorId: args.data.actorId,
        referenciaId: args.data.referenciaId,
        mensaje: args.data.mensaje,
        leida: false,
        creadoEn: new Date(),
      })),
    }
    handler = new NotificationEventHandler(notificacionRepo)
  })

  it('handleResenaLikeada crea notificación like_resena usando INotificacionRepository', async () => {
    await handler.handleResenaLikeada({
      eventName: 'resena.likeada',
      occurredOn: new Date(),
      resenaId: 'res-1',
      autorId: 'author-1',
      usuarioId: 'user-2',
    })

    expect(notificacionRepo.create).toHaveBeenCalledWith({
      data: {
        usuarioId: 'author-1',
        tipo: 'like_resena',
        actorId: 'user-2',
        referenciaId: 'res-1',
        mensaje: 'Le dio me gusta a tu reseña.',
        leida: false,
      },
    })
    expect(SocketServer.emitToUserSafe).toHaveBeenCalledWith(
      'author-1',
      'nueva_notificacion',
      expect.any(Object)
    )
  })

  it('handlePublicacionLikeada crea notificación like_publicacion (distinta de like_resena)', async () => {
    await handler.handlePublicacionLikeada({
      eventName: 'publicacion.likeada',
      occurredOn: new Date(),
      publicacionId: 'pub-1',
      autorId: 'author-1',
      usuarioId: 'user-2',
    })

    expect(notificacionRepo.create).toHaveBeenCalledWith({
      data: {
        usuarioId: 'author-1',
        tipo: 'like_publicacion',
        actorId: 'user-2',
        referenciaId: 'pub-1',
        mensaje: 'Le dio me gusta a tu publicación.',
        leida: false,
      },
    })
    expect(SocketServer.emitToUserSafe).toHaveBeenCalledWith(
      'author-1',
      'nueva_notificacion',
      expect.any(Object)
    )
  })

  it('ignora likes del propio autor', async () => {
    await handler.handlePublicacionLikeada({
      eventName: 'publicacion.likeada',
      occurredOn: new Date(),
      publicacionId: 'pub-1',
      autorId: 'author-1',
      usuarioId: 'author-1',
    })

    expect(notificacionRepo.create).not.toHaveBeenCalled()
  })
})
