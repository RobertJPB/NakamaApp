import { IFeedCache } from '../../domain/cache/IFeedCache'
import { getSharedRedisClient } from './redisClient'
import type Redis from 'ioredis'

export class RedisFeedCache implements IFeedCache {
  private redis: Redis | null = null
  private readonly TTL_SECONDS = 45
  private readonly PREFIX = 'nakama:feed:'

  constructor() {
    this.redis = getSharedRedisClient()
  }

  async get(usuarioId: string): Promise<Record<string, any>[] | null> {
    if (!this.redis) return null
    try {
      const data = await this.redis.get(this.PREFIX + usuarioId)
      if (!data) return null
      return JSON.parse(data)
    } catch {
      return null
    }
  }

  async set(usuarioId: string, feed: Record<string, any>[]): Promise<void> {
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
