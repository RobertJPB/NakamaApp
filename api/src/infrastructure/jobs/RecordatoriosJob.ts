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
          const noti = await notificacionRepo.create({
            data: {
              usuarioId: recordatorio.usuarioId,
              tipo: 'estreno_anime',
              referenciaId: recordatorio.externalId,
              contenido: `¡El estreno de "${recordatorio.titulo}" ya está disponible!`,
              leida: false,
            } as any,
          })
          try {
            SocketServer.getInstance().emitToUser(
              recordatorio.usuarioId,
              'nueva_notificacion',
              noti
            )
          } catch {
            /* ignorar */
          }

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
        }

        await recordatorioRepo.marcarNotificados(idsNotificados)
        logger.info(`[CRON] Se han generado ${idsNotificados.length} notificaciones de estrenos.`)
      } catch (error) {
        logger.error({ err: error }, '[CRON] Error al procesar recordatorios:')
      }
    })
  }
}
