import { env } from './env'

const normalizeOrigin = (o?: string) => (o ? o.trim().replace(/\/$/, '') : '')

const originsFromEnv = [
  'https://nakama-app-web.vercel.app',
  env.FRONTEND_URL,
  ...(env.CORS_ORIGINS ? env.CORS_ORIGINS.split(',') : []),
]
  .map(normalizeOrigin)
  .filter(Boolean)

export const STATIC_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'capacitor://localhost',
  'http://localhost',
  'https://localhost',
  ...originsFromEnv,
])

export const checkCorsOrigin = (
  origin: string | undefined,
  cb: (err: Error | null, allow?: boolean) => void
) => {
  if (!origin || STATIC_ORIGINS.has(origin)) return cb(null, true)
  if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) return cb(null, true)
  if (/^(capacitor|https?):\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true)

  cb(new Error(`CORS: origin ${origin} not allowed.`))
}
