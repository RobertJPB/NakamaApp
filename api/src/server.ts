import './config/env'
import 'dotenv/config'
import app from './presentation/app'
import { initCronJobs } from './infrastructure/cron'

import { env } from './config/env'
import { logger } from './config/logger'

import { createServer } from 'http'
import { SocketServer } from './infrastructure/websocket/SocketServer'

const PORT = env.PORT || 4000

// Las tareas programadas (recolección de noticias) corren fuera del proceso API
// por defecto. Para habilitarlas aquí, definir RUN_CRON=true en el entorno.
// Alternativa recomendada: desplegar `node dist/worker.js` como proceso separado.
if (env.RUN_CRON === 'true') {
  initCronJobs()
}

const httpServer = createServer(app)

// Inicializar WebSocket Server
SocketServer.initialize(httpServer)
import { evaluadorLogros } from './application/services/EvaluadorLogrosService'
import { container } from './infrastructure/container'
evaluadorLogros.setSocketServer(SocketServer.getInstance().getIO())
evaluadorLogros.setLogrosUseCases(container.logrosUseCases)

httpServer.listen(PORT, () => {
  logger.info(`🚀 Nakama API corriendo en http://localhost:${PORT}`)
})

// Manejo de errores no controlados para evitar caídas silenciosas
process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Excepción no capturada')
  if (process.env.NODE_ENV === 'production') {
    process.exit(1)
  }
})

process.on('unhandledRejection', (reason, promise) => {
  logger.error({ reason, promise }, 'Promesa rechazada no manejada')
  if (process.env.NODE_ENV === 'production') {
    process.exit(1)
  }
})
