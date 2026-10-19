import { Request, Response, NextFunction } from 'express'
import { logger } from '../../config/logger'

interface ConcurrencyLimiterOptions {
  maxConcurrent: number
  maxQueue?: number
  timeoutMs?: number
  resourceName?: string
}

/**
 * Limitador de concurrencia y cola de espera para endpoints de alta carga en BD.
 * 
 * Protege el pooler de conexiones de PostgreSQL (Supabase) evitando que una avalancha
 * de consultas concurrentes durante un arranque en frío o un pico de tráfico sature
 * el pool de conexiones de Prisma y cause timeouts en cascada.
 */
export function createConcurrencyLimiter(options: ConcurrencyLimiterOptions) {
  const {
    maxConcurrent,
    maxQueue = 100,
    timeoutMs = 5000,
    resourceName = 'recurso',
  } = options

  let activeCount = 0
  const queue: Array<() => void> = []

  return (req: Request, res: Response, next: NextFunction) => {
    // Si hay cupo de concurrencia disponible, ejecutar inmediatamente
    if (activeCount < maxConcurrent) {
      activeCount++
      const release = () => {
        activeCount--
        if (queue.length > 0) {
          const nextInQueue = queue.shift()
          if (nextInQueue) {
            activeCount++
            nextInQueue()
          }
        }
      }

      res.on('finish', release)
      res.on('close', release)
      return next()
    }

    // Si la cola está llena, rechazar con 503 y Retry-After (shedding de carga controlado)
    if (queue.length >= maxQueue) {
      logger.warn(
        { resourceName, activeCount, queueLength: queue.length, path: req.path },
        `[ConcurrencyLimiter] Cola de concurrencia saturada para ${resourceName} -> Devolviendo 503`
      )
      res.setHeader('Retry-After', '1')
      return res.status(503).json({
        error: `El servicio de ${resourceName} está recibiendo alta demanda. Intente de nuevo en un segundo.`,
      })
    }

    // Encolar la petición y configurar timeout
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      const index = queue.indexOf(execute)
      if (index !== -1) queue.splice(index, 1)
      res.setHeader('Retry-After', '1')
      return res.status(503).json({
        error: `Tiempo de espera excedido en cola de ${resourceName}. Intente de nuevo.`,
      })
    }, timeoutMs)

    const execute = () => {
      clearTimeout(timer)
      if (timedOut) return

      const release = () => {
        activeCount--
        if (queue.length > 0) {
          const nextInQueue = queue.shift()
          if (nextInQueue) {
            activeCount++
            nextInQueue()
          }
        }
      }

      res.on('finish', release)
      res.on('close', release)
      next()
    }

    queue.push(execute)
  }
}

export const feedConcurrencyLimiter = createConcurrencyLimiter({
  maxConcurrent: 15, // Alineado con el pooler de PostgreSQL
  maxQueue: 100,
  timeoutMs: 5000,
  resourceName: 'feed',
})
