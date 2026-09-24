import cron from 'node-cron'
import { NewsScraperService } from './services/NewsScraperService'
import { SyncJikanJob } from '../presentation/jobs/SyncJikanJob'
import { RecordatoriosJob } from '../presentation/jobs/RecordatoriosJob'

const newsScraper = new NewsScraperService()

export function initCronJobs() {
  console.log('Inicializando tareas programadas (Cron)...')

  // Ejecutar todos los días a la medianoche (00:00)
  cron.schedule('0 0 * * *', async () => {
    console.log('Cron: Ejecutando recolección de noticias diarias...')
    await newsScraper.fetchAndStoreNews()
  })

  // Ping cada 10 minutos para mantener Render despierto (evitar cold start)
  cron.schedule('*/10 * * * *', async () => {
    try {
      await fetch('https://nakamaapp.onrender.com/health')
      console.log('[Keep-alive] Ping enviado a Render OK')
    } catch {
      console.warn('[Keep-alive] Ping fallido — servidor posiblemente dormido')
    }
  })

  // Sincronización con Jikan API
  SyncJikanJob.init()

  // Recordatorios de estreno
  RecordatoriosJob.init()
}
