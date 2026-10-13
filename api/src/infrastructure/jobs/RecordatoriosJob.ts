import { logger } from '../../config/logger'
import cron from 'node-cron'
import {
  recordatorioRepo,
  notificacionRepo,
  usuarioRepo,
} from '../container/repositories'
import { emailService } from '../container/services'
import { SocketServer } from '../websocket/SocketServer'

export class RecordatoriosJob {
  static init() {
    cron.schedule('0 0 * * *', async () => {
      logger.info('[CRON] Ejecutando comprobación de recordatorios de estrenos...')
      try {
        const hoy = new Date()
        const pendientes = await recordatorioRepo.findPendientesDeNotificar(hoy)

        if (pendientes.length === 0) {
          logger.info('[CRON] No hay estrenos pendientes para notificar hoy.')
          return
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

            SocketServer.emitToUserSafe(
              recordatorio.usuarioId,
              'nueva_notificacion',
              noti
            )

            try {
              const user = await usuarioRepo.findById(recordatorio.usuarioId)
              if (user && user.email) {
                const linkAnime = `${process.env.FRONTEND_URL || 'https://nakama-app.com'}/anime/${recordatorio.externalId}`
                await emailService.notificarEstreno(
                  user.email,
                  recordatorio.titulo,
                  linkAnime
                )
              }
            } catch (e) {
              logger.error({ err: e }, '[CRON] Error enviando correo de estreno')
            }

            idsNotificados.push(recordatorio.id)
          } catch (itemError) {
            logger.error({ err: itemError, recordatorioId: recordatorio.id }, '[CRON] Error procesando recordatorio individual')
          }
        }

        if (idsNotificados.length > 0) {
          await recordatorioRepo.marcarNotificados(idsNotificados)
        }
        logger.info(`[CRON] Se han generado ${idsNotificados.length} notificaciones de estrenos.`)
      } catch (error) {
        logger.error({ err: error }, '[CRON] Error al procesar recordatorios:')
      }
    })
  }
}
