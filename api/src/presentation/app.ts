import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from '../config/env'
import { limiterGeneral } from './middlewares/rateLimit'
import { errorMiddleware } from './middlewares/error.middleware'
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

import { RecordatoriosJob } from './jobs/RecordatoriosJob'

const app = express()

// Necesario en Render (y Vercel/Heroku) para leer correctamente las IPs reales de los usuarios
// y no la del balanceador de carga (si no, el rate limit bloquea a todo el mundo a la vez)
app.set('trust proxy', 1)

app.use(helmet())

const ALLOWED_ORIGINS = new Set([
  'https://nakama-app-web.vercel.app',
  env.FRONTEND_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  ...(env.CORS_ORIGINS
    ? env.CORS_ORIGINS.split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : []),
])

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow requests with no origin (e.g. curl, Postman)
      if (!origin || ALLOWED_ORIGINS.has(origin)) return cb(null, true)

      // Allow any localhost/127.0.0.1 port for Vite development flexibility
      if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
        return cb(null, true)
      }

      // Los orígenes de producción/preview deben agregarse explícitamente
      // (FRONTEND_URL o CORS_ORIGINS). Ya no se acepta cualquier subdominio .vercel.app.
      cb(
        new Error(
          `CORS: origin ${origin} not allowed. Allowed: ${Array.from(ALLOWED_ORIGINS).join(', ')}`
        )
      )
    },
    credentials: true,
  })
)

// Importante: El limitador de requests debe ir DESPUÉS de CORS para que, si el limitador
// bloquea una petición, la respuesta de error siga teniendo los headers CORS y el navegador no lance fallo de red.
app.use(limiterGeneral)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ limit: '1mb', extended: true }))

app.get('/health', (_req, res) => res.json({ status: 'ok', app: 'Nakama API' }))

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
app.use('/api/mangas', mangaRoutes)
app.use('/api/merchandising', merchandisingRoutes)
app.use('/api/admin', adminRoutes)

// Inicializar Jobs
RecordatoriosJob.init()

app.use(errorMiddleware)

export default app
