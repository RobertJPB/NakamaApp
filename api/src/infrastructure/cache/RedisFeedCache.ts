import Redis from 'ioredis'
import { env } from '../../config/env'
import { IFeedCache } from '../../domain/cache/IFeedCache'
import { logger } from '../../config/logger'

export class RedisFeedCache implements IFeedCache {
  private redis: Redis | null = null
  private readonly TTL_SECONDS = 45
  private readonly PREFIX = 'nakama:feed:'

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
          logger.warn({ err: err.message }, '[RedisFeedCache] Redis error, disabled cache.')
          this.redis = null
        })
      } catch (err) {
        logger.warn({ err }, '[RedisFeedCache] Could not init Redis.')
        this.redis = null
      }
    }
  }

  async get(usuarioId: string): Promise<import('../../../domain/entities/Resena').ResenaFeedDTO[] | null> {
    if (!this.redis) return null
    try {
      const data = await this.redis.get(this.PREFIX + usuarioId)
      if (!data) return null
      return JSON.parse(data)
    } catch {
      return null
    }
  }

  async set(usuarioId: string, feed: import('../../../domain/entities/Resena').ResenaFeedDTO[]): Promise<void> {
    if (!this.redis) return
    try {
      await this.redis.setex(this.PREFIX + usuarioId, this.TTL_SECONDS, JSON.stringify(feed))
    } catch {
      // Ignorar error de caché
    }
  }

  async invalidate(usuarioId: string): Promise<void> {
    if (!this.redis) return
    try {
      await this.redis.del(this.PREFIX + usuarioId)
    } catch {
      // Ignorar error
    }
  }
}
