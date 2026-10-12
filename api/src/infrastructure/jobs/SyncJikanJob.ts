import { logger } from '../../config/logger'
import cron from 'node-cron'
import { JikanSyncService } from '../../application/services/sync/JikanSyncService'
import { animeRepo } from '../container/repositories'

const syncService = new JikanSyncService()

export class SyncJikanJob {
  static init() {
    // Ejecutar todos los días a las 03:00 AM
    cron.schedule('0 3 * * *', async () => {
      logger.info('[CRON] Iniciando sincronización nocturna con Jikan API...')
      try {
        await syncService.syncTemporadaActual(animeRepo)
      } catch (error) {
        logger.error({ err: error }, '[CRON] Falla en sincronización de Jikan:')
      }
    })
  }
}
