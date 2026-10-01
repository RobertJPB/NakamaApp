import Redis from 'ioredis'
import { env } from '../../config/env'
import { logger } from '../../config/logger'

export class RedisJikanCache {
  private redis: Redis | null = null
  // 12 hours TTL for anime schedules and upcoming, as they don't change often
  private readonly TTL_SECONDS = 60 * 60 * 12
  private readonly PREFIX = 'nakama:jikan:'

  constructor() {
    if (env.REDIS_URL) {
      try {
        this.redis = new Redis(env.REDIS_URL, {
          lazyConnect: true,
          maxRetriesPerRequest: 1,
          enableOfflineQueue: false,
          connectTimeout: 3000,
        })

        this.redis.on('error', (err) => {
          logger.warn({ err: err.message }, '[RedisJikanCache] Redis error, disabled cache.')
          this.redis = null
        })
      } catch (err) {
        logger.warn({ err }, '[RedisJikanCache] Could not init Redis.')
        this.redis = null
      }
    }
  }

  async get(key: string): Promise<any | null> {
    if (!this.redis) return null
    try {
      const data = await this.redis.get(this.PREFIX + key)
      if (!data) return null
      return JSON.parse(data)
    } catch {
      return null
    }
  }

  async set(key: string, data: any): Promise<void> {
    if (!this.redis) return
    try {
      await this.redis.setex(this.PREFIX + key, this.TTL_SECONDS, JSON.stringify(data))
    } catch {
      // Ignorar error de caché
    }
  }
}
