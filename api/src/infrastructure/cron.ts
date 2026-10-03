import cron from 'node-cron'
import { NewsScraperService } from './services/NewsScraperService'
import { SyncJikanJob } from '../presentation/jobs/SyncJikanJob'
import { RecordatoriosJob } from '../presentation/jobs/RecordatoriosJob'
import { LimpiarUsuariosHuerfanosJob } from '../presentation/jobs/LimpiarUsuariosHuerfanosJob'
import { logger } from '../config/logger'

const newsScraper = new NewsScraperService()

export function initCronJobs() {
  logger.info('Inicializando tareas programadas (Cron)...')

  // Ejecutar todos los días a la medianoche (00:00)
  cron.schedule('0 0 * * *', async () => {
    logger.info('Cron: Ejecutando recolección de noticias diarias...')
    await newsScraper.fetchAndStoreNews()
  })

  // Ping cada 10 minutos para mantener Render despierto (evitar cold start)
  cron.schedule('*/10 * * * *', async () => {
    try {
      await fetch('https://nakamaapp.onrender.com/health')
      logger.info('[Keep-alive] Ping enviado a Render OK')
    } catch {
      logger.warn('[Keep-alive] Ping fallido — servidor posiblemente dormido')
    }
  })

  // Sincronización con Jikan API
  SyncJikanJob.init()

  // Recordatorios de estreno
  RecordatoriosJob.init()

  // Limpieza de usuarios huérfanos de Auth
  LimpiarUsuariosHuerfanosJob.init()
}
