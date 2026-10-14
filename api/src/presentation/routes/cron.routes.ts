import { Router, Request, Response, NextFunction } from 'express'
import { env } from '../../config/env'
import { RecordatoriosJob } from '../../infrastructure/jobs/RecordatoriosJob'
import { NewsScraperService } from '../../infrastructure/services/NewsScraperService'
import { LimpiarUsuariosHuerfanosJob } from '../../infrastructure/jobs/LimpiarUsuariosHuerfanosJob'
import { withDistributedLock } from '../../infrastructure/cache/redisClient'
import { logger } from '../../config/logger'
import { validate } from '../middlewares/validate.middleware'
import { emptySchema } from '../validations/schemas'

const router = Router()
const newsScraper = new NewsScraperService()

export function cronAuth(req: Request, res: Response, next: NextFunction) {
  const secret = env.CRON_SECRET || 'nakama-cron-secret-fallback'
  const authHeader = req.headers.authorization
  const headerSecret = req.headers['x-cron-secret']
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : headerSecret

  if (!token || token !== secret) {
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
    const lockResult = await withDistributedLock('nakama:lock:limpiar-huerfanos', 3600, async () => {
      await LimpiarUsuariosHuerfanosJob.runCleanup()
    })
    res.json({ ok: true, job: 'limpiar-huerfanos', lockResult })
  } catch (err) {
    logger.error({ err }, '[CronRoute] Error ejecutando limpieza de usuarios huérfanos')
    res.status(500).json({ error: 'Error ejecutando limpieza' })
  }
})

export default router
