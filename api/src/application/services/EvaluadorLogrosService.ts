import { logger } from '../../utils/logger'
import { LogrosUseCases } from '../usecases/logros/LogrosUseCases'
import { Server } from 'socket.io'

export type SocketIOProvider = () => Server | undefined

export class EvaluadorLogrosService {
  constructor(
    private readonly logrosUseCases: LogrosUseCases,
    private readonly ioProvider?: SocketIOProvider | Server
  ) {}

  private getIO(): Server | undefined {
    if (!this.ioProvider) return undefined
    if (typeof this.ioProvider === 'function') {
      try {
        return this.ioProvider()
      } catch {
        return undefined
      }
    }
    return this.ioProvider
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
        logrosUsuario.filter((lu: { desbloqueado?: boolean; id: string }) => lu.desbloqueado).map((lu: { id: string }) => lu.id)
      )

      for (const logro of todosLosLogros) {
        if (!logrosDesbloqueadosIds.has(logro.id)) {
          const desbloqueado = await activeUseCases.verificarYOtorgarLogro(
            usuarioId,
            logro.condicion
          )
          if (desbloqueado) {
            const io = this.getIO()
            if (io) {
              io.to(`user_${usuarioId}`).emit('nuevo_logro', {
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
