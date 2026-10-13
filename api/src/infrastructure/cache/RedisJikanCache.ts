import { getSharedRedisClient } from './redisClient'
import type Redis from 'ioredis'

export class RedisJikanCache {
  private redis: Redis | null = null
  // 12 hours TTL for anime schedules and upcoming, as they don't change often
  private readonly TTL_SECONDS = 60 * 60 * 12
  private readonly PREFIX = 'nakama:jikan:'

  constructor() {
    this.redis = getSharedRedisClient()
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
