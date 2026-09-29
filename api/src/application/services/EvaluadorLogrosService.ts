import { logger } from '../../../../../../../../utils/logger'
import { container } from '../../infrastructure/container'
import { Server } from 'socket.io'

export class EvaluadorLogrosService {
  constructor(private io?: Server) {}

  public setSocketServer(io: Server) {
    this.io = io
  }

  /**
   * Evalúa todos los logros de un usuario.
   * Si desbloquea alguno nuevo, lo guarda y emite un evento por WebSocket.
   */
  async evaluarLogros(usuarioId: string) {
    try {
      const todosLosLogros = await container.logrosUseCases.obtenerTodosLosLogros()
      const logrosUsuario = await container.logrosUseCases.obtenerLogrosUsuario(usuarioId)

      const logrosDesbloqueadosIds = new Set(
        logrosUsuario.filter((lu: any) => lu.desbloqueado).map((lu: any) => lu.id)
      )

      for (const logro of todosLosLogros) {
        if (!logrosDesbloqueadosIds.has(logro.id)) {
          const desbloqueado = await container.logrosUseCases.verificarYOtorgarLogro(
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
        `[EvaluadorLogros] Error al evaluar logros para el usuario ${usuarioId}:`,
        error
      )
    }
  }
}

export const evaluadorLogros = new EvaluadorLogrosService()
