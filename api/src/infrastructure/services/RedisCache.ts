import { getSharedRedisClient } from '../cache/redisClient'
import { crearCacheEnMemoria, ICache } from './boundedCache'

/**
 * Caché con respaldo opcional en Redis.
 * - Sin REDIS_URL: comportamiento idéntico a la caché en memoria (nada cambia).
 * - Con REDIS_URL: la caché en memoria responde si ya tiene el dato; si está frío,
 *   lee de Redis de forma asíncrona y puebla la memoria local en la primera petición.
 *
 * Si Redis no está disponible (conexión fallida o caída), se desactiva en
 * silencio y se continúa solo con la memoria: nunca bloquea ni rompe requests.
 */
export function crearCacheConRespaldoRedis<K, V>(maxEntradas: number, ttlMs: number): ICache<K, V> {
  const memoria = crearCacheEnMemoria<K, V>(maxEntradas, ttlMs)
  const prefijo = 'nakama:cache:'
  const llave = (key: K): string => prefijo + String(key)

  function redis(): import('ioredis').default | null {
    return getSharedRedisClient()
  }

  return {
    async get(key: K): Promise<V | undefined> {
      const valor = memoria.get(key)
      if (valor !== undefined) return valor

      const r = redis()
      if (r) {
        try {
          const raw = await r.get(llave(key))
          if (raw) {
            const parsed = JSON.parse(raw) as V
            memoria.set(key, parsed)
            return parsed
          }
        } catch {
          /* dato corrupto o fallo temporal en Redis: se ignora */
        }
      }
      return undefined
    },

    set(key: K, data: V): void {
      memoria.set(key, data)
      const r = redis()
      if (r) {
        r.set(llave(key), JSON.stringify(data), 'EX', Math.max(1, Math.ceil(ttlMs / 1000))).catch(
          () => undefined
        )
      }
    },

    delete(key: K): void {
      memoria.delete(key)
      const r = redis()
      if (r) {
        r.del(llave(key)).catch(() => undefined)
      }
    },
  }
}
