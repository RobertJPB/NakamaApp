// Infrastructure layer — service and cache singletons
// Depends on repositories for services that need them at construction time.

import { KitsuService } from '../external/kitsu/KitsuService'
import { EmailService } from '../../application/services/EmailService'
import { StripeService } from '../services/StripeService'
import { SupabaseAuthService } from '../auth/SupabaseAuthService'
import { RedisFeedCache } from '../cache/RedisFeedCache'
import { crearCacheConRespaldoRedis } from '../services/RedisCache'
import { RedisJikanCache } from '../cache/RedisJikanCache'
import { usuarioRepo, suscripcionRepo, webhookRepo } from './repositories'
import { AnimeDetalleCompletoDTO } from '../../application/dto/anime/AnimeDetalleDTO'

export const feedCache = new RedisFeedCache()
export const animeCache = crearCacheConRespaldoRedis<string, AnimeDetalleCompletoDTO>(
  200,
  60 * 60 * 1000
)
export const jikanCache = new RedisJikanCache()

import { unitOfWork } from '../database/PrismaUnitOfWork'

export const animeService = new KitsuService()
export const emailService = new EmailService()
export const stripeService = new StripeService(
  usuarioRepo,
  suscripcionRepo,
  webhookRepo,
  unitOfWork
)
export const supabaseAuthService = new SupabaseAuthService()

// Note: RecordatorioController has a circular dep pattern; constructed with empty object
// until a proper factory is set up.
