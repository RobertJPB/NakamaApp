import cron from 'node-cron'
import { NewsScraperService } from './services/NewsScraperService'
import { SyncJikanJob } from './jobs/SyncJikanJob'
import { RecordatoriosJob } from './jobs/RecordatoriosJob'
import { LimpiarUsuariosHuerfanosJob } from './jobs/LimpiarUsuariosHuerfanosJob'
import { logger } from '../config/logger'

import { withDistributedLock } from './cache/redisClient'

const newsScraper = new NewsScraperService()

export function initCronJobs() {
  logger.info('Inicializando tareas programadas (Cron)...')

  // Ejecutar todos los días a la medianoche (00:00)
  cron.schedule('0 0 * * *', async () => {
    await withDistributedLock('nakama:lock:news-scraper', 3600, async () => {
      logger.info('Cron: Ejecutando recolección de noticias diarias...')
      await newsScraper.fetchAndStoreNews()
    })
  })

  // Sincronización con Jikan API
  SyncJikanJob.init()

  // Recordatorios de estreno
  RecordatoriosJob.init()

  // Limpieza de usuarios huérfanos de Auth
  LimpiarUsuariosHuerfanosJob.init()
}
