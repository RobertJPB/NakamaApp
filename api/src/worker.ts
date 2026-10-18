import './config/env'
import 'dotenv/config'
// Carga explícita del composition root para registrar todos los módulos y listeners de eventos de dominio (pagos, comunidad, etc.)
import './infrastructure/container'
import { initCronJobs } from './infrastructure/cron'
import { logger } from './config/logger'

// Worker independiente: ejecuta las tareas programadas (recolección de noticias, jobs de outbox, sincronizaciones)
// fuera del proceso de la API, con todos los handlers del eventBus debidamente registrados.
// Desplegar con: node dist/worker.js (o pnpm worker en desarrollo)
logger.info('🚀 Nakama worker iniciado (cron y listeners registrados fuera del proceso API)')
initCronJobs()
