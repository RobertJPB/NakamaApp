import Redis from 'ioredis'
import { env } from '../../config/env'
import { logger } from '../../config/logger'

let sharedClient: Redis | null = null

/**
 * Retorna una instancia singleton compartida de Redis si env.REDIS_URL está configurada.
 * Evita abrir conexiones independientes por cada módulo/caché.
 */
export function getSharedRedisClient(): Redis | null {
  if (!env.REDIS_URL) return null

  if (!sharedClient) {
    try {
      sharedClient = new Redis(env.REDIS_URL, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        connectTimeout: 3000,
      })
      sharedClient.on('error', (err) => {
        logger.warn({ err: err.message }, '[SharedRedis] Advertencia de conexión Redis')
      })
    } catch (err) {
      logger.warn({ err }, '[SharedRedis] No se pudo inicializar cliente Redis compartido')
      sharedClient = null
    }
  }

  return sharedClient
}
