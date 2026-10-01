import { Server as HttpServer } from 'http'
import { Server, Socket } from 'socket.io'
import { env } from '../../config/env'
import { logger } from '../../config/logger'
import { verifyToken } from '../auth/SupabaseAuthMiddleware'

import { checkCorsOrigin } from '../../config/cors'
import { createAdapter } from '@socket.io/redis-adapter'
import Redis from 'ioredis'

export class SocketServer {
  private static instance: SocketServer
  private io: Server

  private constructor(server: HttpServer) {
    this.io = new Server(server, {
      cors: {
        origin: checkCorsOrigin as any,
        credentials: true,
      },
    })

    if (env.REDIS_URL) {
      const pubClient = new Redis(env.REDIS_URL)
      const subClient = pubClient.duplicate()
      pubClient.on('error', (err) => logger.error({ err }, 'Redis PubClient Error in Socket.io'))
      subClient.on('error', (err) => logger.error({ err }, 'Redis SubClient Error in Socket.io'))
      
      this.io.adapter(createAdapter(pubClient, subClient))
      logger.info('Redis Adapter configurado para Socket.io')
    }

    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '')
        if (!token) {
          return next(new Error('Authentication error: Token requerido'))
        }
        
        const userId = await verifyToken(token)
        if (!userId) {
          return next(new Error('Authentication error: Token inválido'))
        }
        
        ;(socket as any).userId = userId
        next()
      } catch (err) {
        next(new Error('Authentication error: Error interno'))
      }
    })

    this.io.on('connection', (socket: Socket) => {
      const userId = (socket as any).userId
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

  public getIO(): Server {
    return this.io
  }

  /**
   * Emite un evento a una sala específica (ej. un usuario)
   */
  public emitToUser(userId: string, event: string, data: any) {
    this.io.to(`user_${userId}`).emit(event, data)
  }
}
