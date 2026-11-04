import crypto from 'node:crypto'
import { Router, Request, Response, NextFunction } from 'express'
import { env } from '../../config/env'
import { RecordatoriosJob } from '../../infrastructure/jobs/RecordatoriosJob'
import { NewsScraperService } from '../../infrastructure/services/NewsScraperService'
import { LimpiarUsuariosHuerfanosJob } from '../../infrastructure/jobs/LimpiarUsuariosHuerfanosJob'
import { ConfigurarStorageJob } from '../../infrastructure/jobs/ConfigurarStorageJob'
import { withDistributedLock } from '../../infrastructure/cache/redisClient'
import { logger } from '../../config/logger'
import { validate } from '../middlewares/validate.middleware'
import { emptySchema } from '../validations/schemas'

const router = Router()
const newsScraper = new NewsScraperService()

export function cronAuth(req: Request, res: Response, next: NextFunction) {
  const secret = env.CRON_SECRET
  if (!secret) {
    return res.status(401).json({ error: 'No autorizado para invocar cron' })
  }
  const authHeader = req.headers.authorization
  const headerSecret =
    typeof req.headers['x-cron-secret'] === 'string' ? req.headers['x-cron-secret'] : undefined
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : headerSecret

  if (!token) {
    return res.status(401).json({ error: 'No autorizado para invocar cron' })
  }

  const tokenBuf = Buffer.from(token)
  const secretBuf = Buffer.from(secret)

  if (tokenBuf.length !== secretBuf.length || !crypto.timingSafeEqual(tokenBuf, secretBuf)) {
    return res.status(401).json({ error: 'No autorizado para invocar cron' })
  }
  next()
}

router.use(cronAuth)

/** Disparo externo de recordatorios de estreno (despierta servicios dormidos en Render free) */
router.post('/recordatorios', validate(emptySchema), async (_req: Request, res: Response) => {
  try {
    const resultado = await RecordatoriosJob.execute()
    res.json({ ok: true, job: 'recordatorios', ...resultado })
  } catch (err) {
    logger.error({ err }, '[CronRoute] Error ejecutando recordatorios')
    res.status(500).json({ error: 'Error ejecutando recordatorios' })
  }
})

/** Disparo externo de noticias */
router.post('/noticias', validate(emptySchema), async (_req: Request, res: Response) => {
  try {
    const lockResult = await withDistributedLock('nakama:lock:news-scraper', 3600, async () => {
      await newsScraper.fetchAndStoreNews()
    })
    res.json({ ok: true, job: 'noticias', lockResult })
  } catch (err) {
    logger.error({ err }, '[CronRoute] Error ejecutando recolección de noticias')
    res.status(500).json({ error: 'Error ejecutando recolección de noticias' })
  }
})

/** Disparo externo de limpieza de huérfanos */
router.post('/limpiar-huerfanos', validate(emptySchema), async (_req: Request, res: Response) => {
  try {
    const lockResult = await withDistributedLock(
      'nakama:lock:limpiar-huerfanos',
      3600,
      async () => {
        await LimpiarUsuariosHuerfanosJob.runCleanup()
      }
    )
    res.json({ ok: true, job: 'limpiar-huerfanos', lockResult })
  } catch (err) {
    logger.error({ err }, '[CronRoute] Error ejecutando limpieza de usuarios huérfanos')
    res.status(500).json({ error: 'Error ejecutando limpieza' })
  }
})

/** Crea buckets y permisos de Storage y migra los avatares antiguos en base64 (idempotente) */
router.post('/storage', validate(emptySchema), async (_req: Request, res: Response) => {
  try {
    const resultado = await ConfigurarStorageJob.execute()
    res.json({ ok: true, job: 'storage', ...resultado })
  } catch (err) {
    logger.error({ err }, '[CronRoute] Error configurando Storage')
    res.status(500).json({ error: 'Error configurando Storage' })
  }
})

export default router
