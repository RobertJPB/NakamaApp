import { logger } from '../../utils/logger'
import { LogrosUseCases } from '../usecases/logros/LogrosUseCases'
import { Server } from 'socket.io'

export class EvaluadorLogrosService {
  constructor(
    private logrosUseCases?: LogrosUseCases,
    private io?: Server
  ) {}

  public setSocketServer(io: Server) {
    this.io = io
  }

  public setLogrosUseCases(logrosUseCases: LogrosUseCases) {
    this.logrosUseCases = logrosUseCases
  }

  /**
   * Evalúa todos los logros de un usuario.
   * Si desbloquea alguno nuevo, lo guarda y emite un evento por WebSocket.
   */
  async evaluarLogros(usuarioId: string, customUseCases?: LogrosUseCases) {
    const activeUseCases = customUseCases || this.logrosUseCases
    if (!activeUseCases) {
      logger.warn(`[EvaluadorLogros] LogrosUseCases no provisto para el usuario ${usuarioId}`)
      return
    }
    try {
      const todosLosLogros = await activeUseCases.obtenerTodosLosLogros()
      const logrosUsuario = await activeUseCases.obtenerLogrosUsuario(usuarioId)

      const logrosDesbloqueadosIds = new Set(
        logrosUsuario.filter((lu: any) => lu.desbloqueado).map((lu: any) => lu.id)
      )

      for (const logro of todosLosLogros) {
        if (!logrosDesbloqueadosIds.has(logro.id)) {
          const desbloqueado = await activeUseCases.verificarYOtorgarLogro(
            usuarioId,
            logro.condicion
          )
          if (desbloqueado) {
            // Emitir evento por WebSocket si está configurado
            if (this.io) {
              this.io.to(`user_${usuarioId}`).emit('nuevo_logro', {
                logroId: desbloqueado.id,
                nombre: desbloqueado.nombre,
                descripcion: desbloqueado.descripcion,
                imagenUrl: desbloqueado.imagenUrl,
              })
            }
          }
        }
      }
    } catch (error) {
      logger.error(
        { err: error },
        `[EvaluadorLogros] Error al evaluar logros para el usuario ${usuarioId}:`
      )
    }
  }
}

export const evaluadorLogros = new EvaluadorLogrosService()
