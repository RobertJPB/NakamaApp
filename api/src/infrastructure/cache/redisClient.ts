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

/**
 * Ejecuta una tarea protegida por un bloqueo distribuido en Redis.
 * Evita ejecuciones concurrentes o duplicadas entre múltiples instancias del servidor.
 * Si Redis no está disponible o no está configurado, ejecuta la tarea directamente.
 */
export async function withDistributedLock<T>(
  lockKey: string,
  ttlSeconds: number,
  task: () => Promise<T>
): Promise<{ executed: boolean; result?: T }> {
  const client = getSharedRedisClient()
  if (!client) {
    const result = await task()
    return { executed: true, result }
  }

  const token = `${Date.now()}-${Math.random()}`
  try {
    const acquired = await client.set(lockKey, token, 'EX', ttlSeconds, 'NX')
    if (!acquired) {
      logger.info(
        { lockKey },
        '[DistributedLock] Tarea ya en ejecución o procesada por otra instancia'
      )
      return { executed: false }
    }

    const result = await task()
    return { executed: true, result }
  } catch (err) {
    logger.warn(
      { err, lockKey },
      '[DistributedLock] Error de Redis al adquirir lock, ejecutando tarea'
    )
    const result = await task()
    return { executed: true, result }
  }
}
