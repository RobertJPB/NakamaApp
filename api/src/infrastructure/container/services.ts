// Infrastructure layer — service and cache singletons
// Depends on repositories for services that need them at construction time.

import { KitsuService } from '../external/kitsu/KitsuService'
import { EmailService } from '../../application/services/EmailService'
import { StripeService, STRIPE_WEBHOOK_EVENT, StripeWebhookJob } from '../services/StripeService'
import { SupabaseAuthService } from '../auth/SupabaseAuthService'
import { RedisFeedCache } from '../cache/RedisFeedCache'
import { crearCacheConRespaldoRedis } from '../services/RedisCache'
import { RedisJikanCache } from '../cache/RedisJikanCache'
import { usuarioRepo, suscripcionRepo, webhookRepo, eventBus } from './repositories'
import { AnimeDetalleCompletoDTO } from '../../application/dto/anime/AnimeDetalleDTO'

export const feedCache = new RedisFeedCache()
export const animeCache = crearCacheConRespaldoRedis<string, AnimeDetalleCompletoDTO>(
  200,
  60 * 60 * 1000
)
export const jikanCache = new RedisJikanCache()

import { unitOfWork } from '../database/PrismaUnitOfWork'
import { ProcesarEventoStripe } from '../../application/usecases/pagos/ProcesarEventoStripe'

export const animeService = new KitsuService()
export const emailService = new EmailService()
export const procesarEventoStripe = new ProcesarEventoStripe(usuarioRepo, suscripcionRepo)
export const stripeService = new StripeService(
  usuarioRepo,
  suscripcionRepo,
  webhookRepo,
  unitOfWork,
  eventBus,
  procesarEventoStripe
)
eventBus.subscribe<StripeWebhookJob>(STRIPE_WEBHOOK_EVENT, (job) =>
  stripeService.aplicarEventoStripe(job)
)
export const supabaseAuthService = new SupabaseAuthService()

// Note: RecordatorioController has a circular dep pattern; constructed with empty object
// until a proper factory is set up.
