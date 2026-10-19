import { Server as HttpServer } from 'http'
import { Server, Socket } from 'socket.io'
import { env } from '../../config/env'
import { logger } from '../../config/logger'
import { verifyToken } from '../auth/SupabaseAuthMiddleware'

import { checkCorsOrigin } from '../../config/cors'
import { createAdapter } from '@socket.io/redis-adapter'
import { getSharedRedisClient } from '../cache/redisClient'

interface AuthenticatedSocket extends Socket {
  userId?: string
}

export class SocketServer {
  private static instance: SocketServer
  private io: Server

  private constructor(server: HttpServer) {
    this.io = new Server(server, {
      cors: {
        origin: (
          origin: string | undefined,
          callback: (err: Error | null, allow?: boolean) => void
        ) => checkCorsOrigin(origin, callback),
        credentials: true,
      },
    })

    if (env.REDIS_URL) {
      const pubClient = getSharedRedisClient()
      if (pubClient) {
        const subClient = pubClient.duplicate()
        pubClient.on('error', (err) => logger.error({ err }, 'Redis PubClient Error in Socket.io'))
        subClient.on('error', (err) => logger.error({ err }, 'Redis SubClient Error in Socket.io'))

        this.io.adapter(createAdapter(pubClient, subClient))
        logger.info('Redis Adapter configurado para Socket.io')
      }
    }

    this.io.use(async (socket: AuthenticatedSocket, next) => {
      try {
        const token =
          socket.handshake.auth.token ||
          socket.handshake.headers.authorization?.replace('Bearer ', '')
        if (!token) {
          return next(new Error('Authentication error: Token requerido'))
        }

        const userId = await verifyToken(token)
        if (!userId) {
          return next(new Error('Authentication error: Token inválido'))
        }

        socket.userId = userId
        next()
      } catch {
        next(new Error('Authentication error: Error interno'))
      }
    })

    this.io.on('connection', (socket: Socket) => {
      const authSocket = socket as AuthenticatedSocket
      const userId = authSocket.userId
      socket.join(`user_${userId}`)
      // El cliente ya no necesita emitir 'join_user_room', se une automáticamente de forma segura.

      socket.on('disconnect', () => {
        // logger.info(`[Socket] Cliente desconectado: ${socket.id}`)
      })
    })
  }

  public static initialize(server: HttpServer): SocketServer {
    if (!SocketServer.instance) {
      SocketServer.instance = new SocketServer(server)
      logger.info('🔌 Socket.io inicializado correctamente')
    }
    return SocketServer.instance
  }

  public static getInstance(): SocketServer {
    if (!SocketServer.instance) {
      throw new Error('SocketServer no ha sido inicializado. Llama a initialize() primero.')
    }
    return SocketServer.instance
  }

  public static getOptionalInstance(): SocketServer | undefined {
    return SocketServer.instance
  }

  public static emitToUserSafe(userId: string, event: string, data: unknown): void {
    if (SocketServer.instance) {
      SocketServer.instance.emitToUser(userId, event, data)
    } else {
      if (event === 'nueva_notificacion') {
        SocketServer.sendPushDirect(
          userId,
          (data ?? {}) as { mensaje?: string; contenido?: string }
        ).catch(() => {})
      }
    }
  }

  public getIO(): Server {
    return this.io
  }

  /**
   * Emite un evento a una sala específica (ej. un usuario)
   */
  public emitToUser(userId: string, event: string, data: unknown) {
    this.io.to(`user_${userId}`).emit(event, data)

    // Si es una notificación, disparamos también Push a sus dispositivos
    if (event === 'nueva_notificacion') {
      SocketServer.sendPushDirect(
        userId,
        (data ?? {}) as { mensaje?: string; contenido?: string }
      ).catch(() => {})
    }
  }

  public static async sendPushDirect(
    userId: string,
    noti: { mensaje?: string; contenido?: string }
  ) {
    try {
      // Importamos dinámicamente para evitar dependencias circulares tempranas
      const { prisma } = await import('../database/prisma/client')
      const { firebaseService } = await import('../services/FirebaseService')

      const dispositivos = await prisma.dispositivo.findMany({
        where: { usuarioId: userId },
      })

      const tokens = dispositivos.map((d) => d.fcmToken)
      if (tokens.length > 0) {
        await firebaseService.sendPushNotificationToUser(
          tokens,
          'Nueva Notificación en Nakama',
          noti.mensaje || noti.contenido || 'Tienes una nueva notificación'
        )
      }
    } catch (error) {
      logger.error({ error }, 'Error al enviar Push Fallback en SocketServer')
    }
  }
}
