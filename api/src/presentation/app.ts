import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import * as Sentry from '@sentry/node'
import { nodeProfilingIntegration } from '@sentry/profiling-node'
import { env } from '../config/env'
import { limiterGeneral } from './middlewares/rateLimit'
import { errorMiddleware } from './middlewares/error.middleware'
import { logger } from '../config/logger'
import pinoHttp from 'pino-http'
import animeRoutes from './routes/anime.routes'
import mangaRoutes from './routes/manga.routes'
import usuarioRoutes from './routes/usuario.routes'
import bibliotecaRoutes from './routes/biblioteca.routes'
import bibliotecaMangaRoutes from './routes/biblioteca-manga.routes'
import resenaRoutes from './routes/resena.routes'
import comunidadRoutes from './routes/comunidad.routes'
import coleccionRoutes from './routes/coleccion.routes'
import feedRoutes from './routes/feed.routes'
import rankingRoutes from './routes/ranking.routes'
import notificacionRoutes from './routes/notificacion.routes'
import noticiasRoutes from './routes/noticias.routes'
import plantillaRoutes from './routes/plantilla.routes'
import reporteRoutes from './routes/reporte.routes'
import pagosRoutes from './routes/pagos.routes'
import logroRoutes from './routes/logro.routes'
import recomendacionRoutes from './routes/recomendacion.routes'
import recordatorioRoutes from './routes/recordatorios.routes'
import adminRoutes from './routes/admin.routes'
import merchandisingRoutes from './routes/merchandising.routes'
import cronRoutes from './routes/cron.routes'

const app = express()

if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    integrations: [nodeProfilingIntegration()],
    tracesSampleRate: 0.1,
    profileSessionSampleRate: 0.1,
    beforeSend(event) {
      // 1. Anonimizar datos de usuario (PII)
      if (event.user) {
        delete event.user.ip_address
        delete event.user.email
      }

      // 2. Sanitizar cabeceras sensibles de la petición HTTP
      if (event.request?.headers) {
        const sensitiveHeaders = [
          'authorization',
          'cookie',
          'set-cookie',
          'x-forwarded-for',
          'cf-connecting-ip',
          'stripe-signature',
          'x-real-ip',
        ]
        for (const header of sensitiveHeaders) {
          if (event.request.headers[header]) {
            event.request.headers[header] = '[REDACTED]'
          }
        }
      }

      // 3. Sanitizar payloads con campos de credenciales
      if (event.request?.data && typeof event.request.data === 'object') {
        const body = { ...(event.request.data as Record<string, unknown>) }
        const sensitiveKeys = ['password', 'contrasena', 'token', 'secret', 'creditCard']
        for (const key of sensitiveKeys) {
          if (key in body) {
            body[key] = '[REDACTED]'
          }
        }
        event.request.data = body
      }

      return event
    },
  })
}

// Necesario en Render (y Vercel/Heroku) para leer correctamente las IPs reales de los usuarios
// y no la del balanceador de carga (si no, el rate limit bloquea a todo el mundo a la vez)
app.set('trust proxy', 1)

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
)

import { checkCorsOrigin } from '../config/cors'

app.use(
  cors({
    origin: checkCorsOrigin,
    credentials: true,
  })
)

// HTTP Logger for structured access logs
app.use(pinoHttp({ logger }))

import { container } from '../infrastructure/container'
import { getSharedRedisClient } from '../infrastructure/cache/redisClient'
import { obtenerMetricasEventLoop } from '../infrastructure/monitoring/eventLoopMonitor'
import { timingSafeEqual } from 'node:crypto'

// Estado y caché de healthcheck:
// Para proteger el pool de conexiones PostgreSQL frente a avalanchas de peticiones o
// probes de orquestadores muy frecuentes (ej. k8s/Render cada segundo), la verificación
// activa de la base de datos se ejecuta de forma asíncrona con un throttle de 5 segundos.
// - Estado inicial: 'connected' (asume arranque optimista mientras se ejecuta el primer check).
// - Ventana de convergencia: si la base de datos cae, /health puede tardar hasta 5 segundos
//   en reflejar 'disconnected' debido a esta caché no bloqueante.
let lastHealthCheck = 0
let lastHealthDbStatus = 'connected'
let isCheckingHealth = false

app.get('/health', async (_req, res) => {
  const health: Record<string, unknown> = {
    status: 'ok',
    app: 'Nakama API',
    commit:
      process.env.RENDER_GIT_COMMIT ||
      process.env.COMMIT_SHA ||
      process.env.GIT_COMMIT ||
      'unknown',
    db: lastHealthDbStatus,
    redis: 'disabled',
    timestamp: new Date().toISOString(),
  }
  // Métricas de event loop disponibles en /api/metrics/event-loop (requiere autenticación)

  const now = Date.now()
  if (now - lastHealthCheck > 5000 && !isCheckingHealth) {
    lastHealthCheck = now
    isCheckingHealth = true
    container
      .checkHealth()
      .then(() => {
        lastHealthDbStatus = 'connected'
      })
      .catch(() => {
        lastHealthDbStatus = 'disconnected'
      })
      .finally(() => {
        isCheckingHealth = false
      })
  }

  if (env.REDIS_URL) {
    health.redis = 'unknown'
    try {
      const client = getSharedRedisClient()
      if (client) {
        await client.ping()
        health.redis = 'connected'
      } else {
        health.redis = 'disconnected'
      }
    } catch {
      health.redis = 'disconnected'
    }
  }

  // La base de datos es crítica para la disponibilidad; Redis es una caché opcional resiliente
  const isHealthy = health.db === 'connected'
  health.status = isHealthy ? (health.redis === 'disconnected' ? 'degraded' : 'ok') : 'error'
  res.status(isHealthy ? 200 : 503).json(health)
})

app.get('/api/metrics/event-loop', (req, res) => {
  // La clave viaja SOLO por header (nunca por query string, que queda en logs de proxies)
  const metricsKey =
    (req.headers['x-metrics-key'] as string | undefined) ||
    req.headers['authorization']?.replace(/^Bearer\s+/i, '')

  let isAuthorized: boolean
  if (env.NODE_ENV !== 'production') {
    // Fuera de producción la ruta queda abierta (razonable en desarrollo local)
    isAuthorized = true
  } else if (env.CRON_SECRET && metricsKey) {
    // Comparación en tiempo constante para evitar timing attacks
    const expected = Buffer.from(env.CRON_SECRET)
    const provided = Buffer.from(metricsKey)
    isAuthorized = expected.length === provided.length && timingSafeEqual(expected, provided)
  } else {
    isAuthorized = false
  }

  if (!isAuthorized) {
    return res.status(401).json({ error: 'No autorizado para consultar métricas internas' })
  }

  res.json({
    metrics: obtenerMetricasEventLoop(),
    timestamp: new Date().toISOString(),
  })
})

// Importante: El limitador de requests debe ir DESPUÉS de CORS y /health para que, si el limitador
// bloquea una petición, la respuesta de error siga teniendo los headers CORS y el navegador no lance fallo de red.
app.use(limiterGeneral)

import { PagosController } from './controllers/PagosController'
const pagosCtrl = new PagosController(container.crearCheckoutSession, container.stripeService)

// Endpoint de webhook de Stripe DEBE ir antes del middleware express.json()
// para que el body llegue en formato raw (Buffer) y la firma se valide correctamente.
app.post(
  '/api/pagos/webhook',
  express.raw({ type: 'application/json' }),
  function validateStripeWebhook(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) {
    next()
  },
  (req, res, next) => {
    void pagosCtrl.webhook(req, res, next)
  }
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ limit: '1mb', extended: true }))

app.use('/api/animes', animeRoutes)
app.use('/api/mangas', mangaRoutes)
app.use('/api/usuarios', usuarioRoutes)
app.use('/api/biblioteca', bibliotecaRoutes)
app.use('/api/biblioteca-manga', bibliotecaMangaRoutes)
app.use('/api/resenas', resenaRoutes)
app.use('/api/comunidades', comunidadRoutes)
app.use('/api/colecciones', coleccionRoutes)
app.use('/api/feed', feedRoutes)
app.use('/api/ranking', rankingRoutes)
app.use('/api/notificaciones', notificacionRoutes)
app.use('/api/noticias', noticiasRoutes)
app.use('/api/plantillas', plantillaRoutes)
app.use('/api/reportes', reporteRoutes)
app.use('/api/pagos', pagosRoutes)
app.use('/api/logros', logroRoutes)
app.use('/api/recomendaciones', recomendacionRoutes)
app.use('/api/recordatorios', recordatorioRoutes)
app.use('/api/merchandising', merchandisingRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/cron', cronRoutes)

// Sentry Error Handler debe ir antes de otros error handlers
// (setupExpressErrorHandler configura el handler de errores en Sentry 8+ y debe ir DESPUÉS de las rutas)
if (env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app)
}

app.use(errorMiddleware)

export default app
