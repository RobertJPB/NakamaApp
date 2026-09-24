import cron from 'node-cron'
import { container } from '../../infrastructure/container'
import { PrismaClient } from '@prisma/client'
import { SocketServer } from '../../infrastructure/websocket/SocketServer'
import { EmailService } from '../../application/services/EmailService'

const prisma = new PrismaClient()
const emailService = new EmailService()

export class RecordatoriosJob {
  static init() {
    // Ejecutar todos los días a las 00:00
    cron.schedule('0 0 * * *', async () => {
      console.log('[CRON] Ejecutando comprobación de recordatorios de estrenos...')
      try {
        const hoy = new Date()
        const pendientes = await container.recordatorioRepo.findPendientesDeNotificar(hoy)

        if (pendientes.length === 0) {
          console.log('[CRON] No hay estrenos pendientes para notificar hoy.')
          return
        }

        const idsNotificados: string[] = []

        // Crear notificaciones masivamente o una por una
        for (const recordatorio of pendientes) {
          const noti = await prisma.notificacion.create({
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
            const user = await prisma.usuario.findUnique({
              where: { id: recordatorio.usuarioId },
              select: { email: true },
            })
            if (user && user.email) {
              const linkAnime = `${process.env.FRONTEND_URL || 'https://nakama-app.com'}/anime/${recordatorio.externalId}`
              await emailService.notificarEstreno(user.email, recordatorio.titulo, linkAnime)
            }
          } catch (e) {
            console.error('[CRON] Error enviando correo de estreno', e)
          }

          idsNotificados.push(recordatorio.id)
        }

        await container.recordatorioRepo.marcarNotificados(idsNotificados)
        console.log(`[CRON] Se han generado ${idsNotificados.length} notificaciones de estrenos.`)
      } catch (error) {
        console.error('[CRON] Error al procesar recordatorios:', error)
      }
    })
  }
}
