import './config/env'
import 'dotenv/config'
import app from './presentation/app'
import { initCronJobs } from './infrastructure/cron'

import { env } from './config/env'
import { logger } from './config/logger'

import { createServer } from 'http'
import { SocketServer } from './infrastructure/websocket/SocketServer'
import { prisma } from './infrastructure/database/prisma/client'
import { getSharedRedisClient } from './infrastructure/cache/redisClient'
import { calentarCaches } from './infrastructure/cache/warmup'
import { iniciarMonitoreoEventLoop } from './infrastructure/monitoring/eventLoopMonitor'

const PORT = env.PORT || 4000
const httpServer = createServer(app)

// Activar monitoreo continuo de retraso del event loop (perf_hooks)
iniciarMonitoreoEventLoop()

// Inicializar WebSocket Server
SocketServer.initialize(httpServer)

// Las tareas programadas (recolección de noticias y recordatorios) corren cuando RUN_CRON=true
// En producción escalada (>1 instancia), RUN_CRON se desactiva en la API y corre en el worker independiente (worker.ts)
if (env.RUN_CRON === 'true') {
  logger.info(
    '[Server] RUN_CRON=true: Inicializando tareas programadas dentro del proceso de la API'
  )
  initCronJobs()
} else {
  logger.info(
    '[Server] RUN_CRON=false: Tareas programadas delegadas al worker independiente (worker.ts)'
  )
}

httpServer.listen(PORT, () => {
  logger.info(`🚀 Nakama API corriendo en http://localhost:${PORT}`)
  // Calentar cachés críticas en segundo plano (arranque en frío seguro)
  calentarCaches().catch((err) => {
    logger.warn({ err }, '[Warmup] Error durante el precalentamiento inicial de cachés')
  })
})

// ─── Apagado Ordenado (Graceful Shutdown) ───────────────────────────
let isShuttingDown = false

async function gracefulShutdown(signal: string) {
  if (isShuttingDown) return
  isShuttingDown = true

  logger.info(`[Shutdown] Recibida señal ${signal}. Iniciando apagado ordenado...`)

  // Forzar salida si el cierre tarda más de 10 segundos
  const forceExitTimeout = setTimeout(() => {
    logger.error('[Shutdown] Tiempo límite de apagado excedido (10s). Forzando terminación.')
    process.exit(1)
  }, 10000)
  forceExitTimeout.unref()

  try {
    // 1. Cerrar WebSockets primero para desconectar clientes y liberar sockets
    try {
      const io = SocketServer.getInstance().getIO()
      io.close()
      logger.info('[Shutdown] Conexiones WebSocket cerradas')
    } catch {
      // SocketServer podría no estar inicializado
    }

    // 2. Cerrar conexiones HTTP inactivas (keep-alive)
    if (typeof httpServer.closeIdleConnections === 'function') {
      httpServer.closeIdleConnections()
    }

    // 3. Dejar de aceptar nuevas conexiones HTTP y esperar a que las pendientes finalicen
    await new Promise<void>((resolve) => {
      httpServer.close((err) => {
        if (err) logger.error({ err }, '[Shutdown] Error cerrando httpServer')
        else logger.info('[Shutdown] Servidor HTTP cerrado correctamente')
        resolve()
      })
    })

    // 4. Desconectar Prisma
    try {
      await prisma.$disconnect()
      logger.info('[Shutdown] Prisma desconectado')
    } catch (err) {
      logger.error({ err }, '[Shutdown] Error desconectando Prisma')
    }

    // 5. Desconectar Redis
    try {
      const redis = getSharedRedisClient()
      if (redis && redis.status !== 'end') {
        await redis.quit()
        logger.info('[Shutdown] Redis desconectado')
      }
    } catch (err) {
      logger.error({ err }, '[Shutdown] Error desconectando Redis')
    }

    logger.info('[Shutdown] Apagado ordenado finalizado con éxito')
    process.exit(0)
  } catch (err) {
    logger.error({ err }, '[Shutdown] Error inesperado durante el apagado')
    process.exit(1)
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
process.on('SIGINT', () => gracefulShutdown('SIGINT'))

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
