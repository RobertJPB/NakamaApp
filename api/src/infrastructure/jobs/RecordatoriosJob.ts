import { logger } from '../../config/logger'
import cron from 'node-cron'
import { recordatorioRepo, notificacionRepo, usuarioRepo } from '../container/repositories'
import { emailService } from '../container/services'
import { SocketServer } from '../websocket/SocketServer'
import { withDistributedLock } from '../cache/redisClient'

export class RecordatoriosJob {
  /**
   * Ejecuta la comprobación y notificación de recordatorios pendientes.
   * Utiliza un lock distribuido en Redis para evitar ejecuciones duplicadas
   * si se invoca desde múltiples réplicas de la API o por triggers externos.
   */
  static async execute(): Promise<{ notificados: number; duplicadoOmitido?: boolean }> {
    const lockResult = await withDistributedLock(
      'nakama:lock:recordatorios-job',
      3600,
      async () => {
        logger.info('[CRON] Ejecutando comprobación de recordatorios de estrenos...')
        const hoy = new Date()
        const pendientes = await recordatorioRepo.findPendientesDeNotificar(hoy)

        if (pendientes.length === 0) {
          logger.info('[CRON] No hay estrenos pendientes para notificar hoy.')
          return 0
        }

        const idsNotificados: string[] = []

        for (const recordatorio of pendientes) {
          try {
            const mensaje = `¡El estreno de "${recordatorio.titulo}" ya está disponible!`
            const noti = await notificacionRepo.create({
              data: {
                usuarioId: recordatorio.usuarioId,
                tipo: 'estreno_anime',
                referenciaId: recordatorio.externalId,
                mensaje,
                contenido: mensaje,
                leida: false,
              },
            })

            SocketServer.emitToUserSafe(recordatorio.usuarioId, 'nueva_notificacion', noti)

            try {
              const user = await usuarioRepo.findById(recordatorio.usuarioId)
              if (user && user.email) {
                const linkAnime = `${process.env.FRONTEND_URL || 'https://nakama-app.com'}/anime/${recordatorio.externalId}`
                await emailService.notificarEstreno(user.email, recordatorio.titulo, linkAnime)
              }
            } catch (e) {
              logger.error({ err: e }, '[CRON] Error enviando correo de estreno')
            }

            idsNotificados.push(recordatorio.id)
          } catch (itemError) {
            logger.error(
              { err: itemError, recordatorioId: recordatorio.id },
              '[CRON] Error procesando recordatorio individual'
            )
          }
        }

        if (idsNotificados.length > 0) {
          await recordatorioRepo.marcarNotificados(idsNotificados)
        }
        logger.info(`[CRON] Se han generado ${idsNotificados.length} notificaciones de estrenos.`)
        return idsNotificados.length
      }
    )

    if (!lockResult.executed) {
      return { notificados: 0, duplicadoOmitido: true }
    }

    return { notificados: lockResult.result ?? 0 }
  }

  static init() {
    cron.schedule('0 0 * * *', async () => {
      try {
        await RecordatoriosJob.execute()
      } catch (error) {
        logger.error({ err: error }, '[CRON] Error al procesar recordatorios:')
      }
    })
  }
}
