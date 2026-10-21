import rateLimit from 'express-rate-limit'
import { RedisStore } from 'rate-limit-redis'
import { getSharedRedisClient } from '../../infrastructure/cache/redisClient'
import { Request } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'

const mensaje = (error: string) => ({ error })

const redisClient = getSharedRedisClient()
const store = redisClient
  ? new RedisStore({
      // @ts-expect-error - ioredis .call is compatible with sendCommand
      sendCommand: (...args: string[]) => redisClient.call(...args),
      prefix: 'nakama:rl:',
    })
  : undefined

const skipRateLimit = (req: Request) => {
  // En producción NUNCA se permite saltar el rate limiting
  if (process.env.NODE_ENV === 'production') {
    return false
  }

  // Fuera de producción (testing / staging no productivo) solo con secreto o flag explícita
  return (
    process.env.RATE_LIMIT_DISABLED === 'true' ||
    process.env.SKIP_RATE_LIMIT === 'true' ||
    (Boolean(process.env.LOAD_TEST_SECRET) &&
      req.headers['x-load-test-secret'] === process.env.LOAD_TEST_SECRET)
  )
}

export const limiterGeneral = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: Number(process.env.RATE_LIMIT_MAX) || 500, // Límite por IP
  message: mensaje('Demasiadas peticiones. Intente nuevamente en 15 minutos.'),
  standardHeaders: true,
  legacyHeaders: false,
  store,
  skip: skipRateLimit,
})

// Límite estricto para el proxy de imágenes: evita que una IP abuse del reenvío
// de imágenes de terceros (Kitsu/AniList/MAL) y agote ancho de banda.
export const limiterProxyImagen = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 60,
  message: mensaje('Demasiadas solicitudes de imágenes. Intente nuevamente en un minuto.'),
  standardHeaders: true,
  legacyHeaders: false,
  store,
  skip: skipRateLimit,
})

export const limiterWrite = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 15, // 15 escrituras por minuto
  keyGenerator: (req: Request) => {
    const authReq = req as AuthRequest
    return authReq.userId ? `usr_${authReq.userId}` : `ip_${req.ip || 'unknown'}`
  },
  message: mensaje('Demasiadas acciones de escritura. Intente nuevamente en un minuto.'),
  standardHeaders: true,
  legacyHeaders: false,
  store,
  skip: skipRateLimit,
})

export const limiterExport = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // 5 exportaciones cada 15 minutos
  keyGenerator: (req: Request) => {
    const authReq = req as AuthRequest
    return authReq.userId ? `export_${authReq.userId}` : `ip_${req.ip || 'unknown'}`
  },
  message: mensaje(
    'Límite de solicitudes de exportación excedido. Intente nuevamente en 15 minutos.'
  ),
  standardHeaders: true,
  legacyHeaders: false,
  store,
  skip: skipRateLimit,
})
