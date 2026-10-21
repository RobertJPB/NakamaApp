import { z } from 'zod'
import 'dotenv/config'

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.string().default('4000'),
    DATABASE_URL: z.string().url(),
    DIRECT_URL: z.string().url().optional(),
    SUPABASE_URL: z.string().url(),
    SUPABASE_ANON_KEY: z.string().min(1),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
    FRONTEND_URL: z
      .string()
      .trim()
      .url()
      .transform((u) => u.replace(/\/$/, ''))
      .default('http://localhost:5173'),
    CORS_ORIGINS: z.string().trim().optional(),
    NEWS_RSS_URL: z.string().trim().url().default('https://ramenparados.com/feed/'),
    REDIS_URL: z.string().optional(),
    RUN_CRON: z.string().optional(),
    CRON_SECRET: z.string().optional(),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
    SENTRY_DSN: z.string().url().optional(),
    STRIPE_SECRET_KEY: z.string().min(1).optional(),
    STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
    STRIPE_PRICE_ID: z.string().min(1).optional(),
    FIREBASE_SERVICE_ACCOUNT: z.string().min(1).optional(),
    ALERT_WEBHOOK_URL: z.string().url().optional(),
    DISABLE_CACHE: z
      .string()
      .optional()
      .transform((val) => val === 'true'),
    TURNSTILE_SECRET_KEY: z.string().min(1).optional(),
    KILLSWITCH_DISABLE_REGISTRO: z.string().optional(),
    KILLSWITCH_DISABLE_RESENAS: z.string().optional(),
    KILLSWITCH_DISABLE_COMUNIDADES: z.string().optional(),
  })
  .refine((data) => !(data.NODE_ENV === 'production' && data.DISABLE_CACHE), {
    message: 'DISABLE_CACHE no puede habilitarse en producción (NODE_ENV=production)',
    path: ['DISABLE_CACHE'],
  })
  .refine((data) => data.NODE_ENV !== 'production' || !!data.SUPABASE_SERVICE_ROLE_KEY, {
    message: 'SUPABASE_SERVICE_ROLE_KEY is required in production',
    path: ['SUPABASE_SERVICE_ROLE_KEY'],
  })
  .refine(
    (data) => {
      if (data.STRIPE_SECRET_KEY && !data.STRIPE_PRICE_ID) {
        return false
      }
      return true
    },
    {
      message: 'STRIPE_PRICE_ID is required when STRIPE_SECRET_KEY is defined',
      path: ['STRIPE_PRICE_ID'],
    }
  )
  .refine((data) => data.NODE_ENV !== 'production' || !!data.CRON_SECRET, {
    message: 'CRON_SECRET is required in production',
    path: ['CRON_SECRET'],
  })

const _env = envSchema.safeParse(process.env)

if (!_env.success) {
  console.error('❌ Invalid environment variables:', _env.error.format())
  process.exit(1)
}

export const env = _env.data
