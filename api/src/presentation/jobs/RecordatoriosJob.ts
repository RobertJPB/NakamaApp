import { logger } from '../../utils/logger'
import cron from 'node-cron'
import { container } from '../../infrastructure/container'
import { SocketServer } from '../../infrastructure/websocket/SocketServer'
export class RecordatoriosJob {
  static init() {
    // Ejecutar todos los días a las 00:00
    cron.schedule('0 0 * * *', async () => {
      logger.info('[CRON] Ejecutando comprobación de recordatorios de estrenos...')
      try {
        const hoy = new Date()
        const pendientes = await container.recordatorioDataService.findPendientesDeNotificar(hoy)

        if (pendientes.length === 0) {
          logger.info('[CRON] No hay estrenos pendientes para notificar hoy.')
          return
        }

        const idsNotificados: string[] = []

        // Crear notificaciones masivamente o una por una
        for (const recordatorio of pendientes) {
          const noti = await container.notificacionDataService.create({
            data: {
              usuarioId: recordatorio.usuarioId,
              tipo: 'estreno_anime',
              referenciaId: recordatorio.externalId,
              mensaje: `¡El estreno de "${recordatorio.titulo}" ya está disponible!`,
            },
            include: {
              actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } },
            },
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
            // Obtener el email del usuario para enviarle el correo
            const user = await container.usuarioDataService.findById(recordatorio.usuarioId)
            if (user && user.email) {
              const linkAnime = `${process.env.FRONTEND_URL || 'https://nakama-app.com'}/anime/${recordatorio.externalId}`
              await container.emailService.notificarEstreno(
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

        await container.recordatorioDataService.marcarNotificados(idsNotificados)
        logger.info(`[CRON] Se han generado ${idsNotificados.length} notificaciones de estrenos.`)
      } catch (error) {
        logger.error({ err: error }, '[CRON] Error al procesar recordatorios:')
      }
    })
  }
}
