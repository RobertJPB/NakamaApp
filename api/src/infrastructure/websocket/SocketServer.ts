import { Server as HttpServer } from 'http'
import { Server, Socket } from 'socket.io'
import { env } from '../../config/env'
import { logger } from '../../config/logger'

export class SocketServer {
  private static instance: SocketServer
  private io: Server

  private constructor(server: HttpServer) {
    const ALLOWED_ORIGINS = [
      'https://nakama-app-web.vercel.app',
      env.FRONTEND_URL,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5174',
      ...(env.CORS_ORIGINS
        ? env.CORS_ORIGINS.split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : []),
    ].filter(Boolean) as string[]

    this.io = new Server(server, {
      cors: {
        origin: ALLOWED_ORIGINS,
        credentials: true,
      },
    })

    this.io.on('connection', (socket: Socket) => {
      // logger.info(`[Socket] Nuevo cliente conectado: ${socket.id}`)

      socket.on('join_user_room', (userId: string) => {
        if (userId) {
          socket.join(`user_${userId}`)
          // logger.info(`[Socket] Cliente ${socket.id} se unió a la sala user_${userId}`)
        }
      })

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
