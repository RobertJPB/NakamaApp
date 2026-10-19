import { ILogger, NoopLogger } from '../ports/ILogger'
import { LogrosUseCases } from '../usecases/logros/LogrosUseCases'

export type NotificationEmitter = (userId: string, event: string, data: unknown) => void

export class EvaluadorLogrosService {
  private readonly logger: ILogger

  constructor(
    private readonly logrosUseCases: LogrosUseCases,
    private readonly notificationEmitter?: NotificationEmitter | (() => unknown),
    logger?: ILogger
  ) {
    this.logger = logger || new NoopLogger()
  }

  private emitEvent(userId: string, event: string, data: unknown): void {
    if (!this.notificationEmitter) return
    try {
      if (typeof this.notificationEmitter === 'function') {
        const res = this.notificationEmitter(userId, event, data)
        if (res && typeof res === 'object' && 'to' in res) {
          const socketEmitter = res as {
            to: (room: string) => { emit: (ev: string, d: unknown) => void }
          }
          if (typeof socketEmitter.to === 'function') {
            socketEmitter.to(`user_${userId}`).emit(event, data)
          }
        }
      }
    } catch {
      /* ignorar fallos de emisión */
    }
  }

  /**
   * Evalúa todos los logros de un usuario.
   * Si desbloquea alguno nuevo, lo guarda y emite un evento por WebSocket.
   */
  async evaluarLogros(usuarioId: string, customUseCases?: LogrosUseCases) {
    const activeUseCases = customUseCases || this.logrosUseCases
    if (!activeUseCases) {
      this.logger.warn(`[EvaluadorLogros] LogrosUseCases no provisto para el usuario ${usuarioId}`)
      return
    }
    try {
      const todosLosLogros = await activeUseCases.obtenerTodosLosLogros()
      const logrosUsuario = await activeUseCases.obtenerLogrosUsuario(usuarioId)

      const logrosDesbloqueadosIds = new Set(
        logrosUsuario
          .filter((lu: { desbloqueado?: boolean; id: string }) => lu.desbloqueado)
          .map((lu: { id: string }) => lu.id)
      )

      for (const logro of todosLosLogros) {
        if (!logrosDesbloqueadosIds.has(logro.id)) {
          const desbloqueado = await activeUseCases.verificarYOtorgarLogro(
            usuarioId,
            logro.condicion
          )
          if (desbloqueado) {
            this.emitEvent(usuarioId, 'nuevo_logro', {
              logroId: desbloqueado.id,
              nombre: desbloqueado.nombre,
              descripcion: desbloqueado.descripcion,
              imagenUrl: desbloqueado.imagenUrl,
            })
          }
        }
      }
    } catch (error) {
      this.logger.error(
        { err: error },
        `[EvaluadorLogros] Error al evaluar logros para el usuario ${usuarioId}:`
      )
    }
  }
}
