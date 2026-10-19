import { IFeedCache } from '../../domain/cache/IFeedCache'
import { getSharedRedisClient } from './redisClient'
import { env } from '../../config/env'
import type Redis from 'ioredis'

export class RedisFeedCache implements IFeedCache {
  private redis: Redis | null = null
  private readonly REDIS_TTL_SECONDS = 60
  private readonly FALLBACK_TTL_SECONDS = 60 // 60s TTL con invalidación reactiva inmediata en escrituras

  private readonly PREFIX = 'nakama:feed:'
  private memoryCache = new Map<string, { data: Record<string, unknown>[]; expiresAt: number }>()

  constructor() {
    this.redis = getSharedRedisClient()
  }

  async get(usuarioId: string): Promise<Record<string, unknown>[] | null> {
    if (env.DISABLE_CACHE) {
      return null
    }
    if (this.redis) {
      try {
        const data = await this.redis.get(this.PREFIX + usuarioId)
        if (data) return JSON.parse(data)
        // Redis-first: si Redis está activo y no tiene la clave (miss o invalidación entre instancias),
        // no debemos servir una copia obsoleta de la memoria local
        return null
      } catch {
        // Fallback a memoria local únicamente si la conexión a Redis falla
      }
    }

    const mem = this.memoryCache.get(usuarioId)
    if (mem) {
      if (Date.now() < mem.expiresAt) return mem.data
      this.memoryCache.delete(usuarioId)
    }

    return null
  }

  async set(usuarioId: string, feed: Record<string, unknown>[]): Promise<void> {
    if (this.redis) {
      try {
        await this.redis.setex(
          this.PREFIX + usuarioId,
          this.REDIS_TTL_SECONDS,
          JSON.stringify(feed)
        )
        return
      } catch {
        // Fallback a memoria local si falla la escritura en Redis
        this.memoryCache.set(usuarioId, {
          data: feed,
          expiresAt: Date.now() + this.FALLBACK_TTL_SECONDS * 1000,
        })
        return
      }
    }

    // Modo sin Redis (desarrollo local / tests unitarios)
    this.memoryCache.set(usuarioId, {
      data: feed,
      expiresAt: Date.now() + this.FALLBACK_TTL_SECONDS * 1000,
    })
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
