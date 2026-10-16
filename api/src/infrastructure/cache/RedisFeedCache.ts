import { IFeedCache } from '../../domain/cache/IFeedCache'
import { getSharedRedisClient } from './redisClient'
import type Redis from 'ioredis'

export class RedisFeedCache implements IFeedCache {
  private redis: Redis | null = null
  private readonly TTL_SECONDS = 300
  private readonly PREFIX = 'nakama:feed:'
  private memoryCache = new Map<string, { data: Record<string, any>[]; expiresAt: number }>()

  constructor() {
    this.redis = getSharedRedisClient()
  }

  async get(usuarioId: string): Promise<Record<string, any>[] | null> {
    if (this.redis) {
      try {
        const data = await this.redis.get(this.PREFIX + usuarioId)
        if (data) return JSON.parse(data)
      } catch {
        // Fallback a memoria local
      }
    }

    const mem = this.memoryCache.get(usuarioId)
    if (mem) {
      if (Date.now() < mem.expiresAt) return mem.data
      this.memoryCache.delete(usuarioId)
    }

    return null
  }

  async set(usuarioId: string, feed: Record<string, any>[]): Promise<void> {
    this.memoryCache.set(usuarioId, {
      data: feed,
      expiresAt: Date.now() + this.TTL_SECONDS * 1000,
    })

    if (this.redis) {
      try {
        await this.redis.setex(this.PREFIX + usuarioId, this.TTL_SECONDS, JSON.stringify(feed))
      } catch {
        // Ignorar error de redis
      }
    }
  }

  async invalidate(usuarioId: string): Promise<void> {
    this.memoryCache.delete(usuarioId)
    if (this.redis) {
      try {
        await this.redis.del(this.PREFIX + usuarioId)
      } catch {
        // Ignorar error
      }
    }
  }
}
