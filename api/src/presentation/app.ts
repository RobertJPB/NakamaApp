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

import { RecordatoriosJob } from '../infrastructure/jobs/RecordatoriosJob'

const app = express()

if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    integrations: [nodeProfilingIntegration()],
    tracesSampleRate: 0.1,
    profileSessionSampleRate: 0.1,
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

// Importante: El limitador de requests debe ir DESPUÉS de CORS para que, si el limitador
// bloquea una petición, la respuesta de error siga teniendo los headers CORS y el navegador no lance fallo de red.
app.use(limiterGeneral)

import { container } from '../infrastructure/container'
import { PagosController } from './controllers/PagosController'
const pagosCtrl = new PagosController(container.usuarioDataService, container.stripeService)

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
  pagosCtrl.webhook as unknown as express.RequestHandler
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ limit: '1mb', extended: true }))

import Redis from 'ioredis'

let healthRedisClient: Redis | null = null

app.get('/health', async (_req, res) => {
  const health: Record<string, string> = {
    status: 'ok',
    app: 'Nakama API',
    db: 'unknown',
    redis: 'disabled',
    timestamp: new Date().toISOString(),
  }

  try {
    await container.checkHealth()
    health.db = 'connected'
  } catch {
    health.status = 'error'
    health.db = 'disconnected'
  }

  if (env.REDIS_URL) {
    health.redis = 'unknown'
    try {
      if (!healthRedisClient) {
        healthRedisClient = new Redis(env.REDIS_URL, {
          maxRetriesPerRequest: 1,
          connectTimeout: 2000,
        })
        healthRedisClient.on('error', (err) =>
          logger.warn({ err }, 'Redis HealthCheck Client Error')
        )
      }
      await healthRedisClient.ping()
      health.redis = 'connected'
    } catch {
      health.status = 'error'
      health.redis = 'disconnected'
    }
  }

  res.status(health.status === 'ok' ? 200 : 503).json(health)
})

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

// Inicializar Jobs
RecordatoriosJob.init()

// Sentry Error Handler debe ir antes de otros error handlers
// (setupExpressErrorHandler configura el handler de errores en Sentry 8+ y debe ir DESPUÉS de las rutas)
if (env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app)
}

app.use(errorMiddleware)

export default app
