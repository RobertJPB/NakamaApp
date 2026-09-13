import cron from 'node-cron'
import { container } from '../../infrastructure/container'
import { PrismaClient } from '@prisma/client'
import { SocketServer } from '../../infrastructure/websocket/SocketServer'

const prisma = new PrismaClient()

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
