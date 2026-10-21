import { Request, Response, NextFunction } from 'express'
import { logger } from '../../config/logger'

export interface ConcurrencyLimiterOptions {
  maxConcurrent: number
  maxQueue?: number
  timeoutMs?: number
  resourceName?: string
}

export interface ConcurrencyLimiterMiddleware {
  (req: Request, res: Response, next: NextFunction): void
  getActiveCount: () => number
  getQueueLength: () => number
}

/**
 * Limitador de concurrencia y cola de espera para endpoints de alta carga en BD.
 *
 * Protege el pooler de conexiones de PostgreSQL (Supabase) evitando que una avalancha
 * de consultas concurrentes durante un arranque en frío o un pico de tráfico sature
 * el pool de conexiones de Prisma y cause timeouts en cascada.
 *
 * Incluye protección contra doble liberación (finish + close) y descarte de peticiones
 * canceladas por el cliente mientras esperan en la cola.
 */
export function createConcurrencyLimiter(
  options: ConcurrencyLimiterOptions
): ConcurrencyLimiterMiddleware {
  const { maxConcurrent, maxQueue = 100, timeoutMs = 5000, resourceName = 'recurso' } = options

  let activeCount = 0
  const queue: Array<() => void> = []

  const dispatchNext = () => {
    while (queue.length > 0 && activeCount < maxConcurrent) {
      const nextInQueue = queue.shift()
      if (nextInQueue) {
        activeCount++
        nextInQueue()
      }
    }
  }

  const createRelease = () => {
    let released = false
    return () => {
      if (released) return
      released = true
      activeCount = Math.max(0, activeCount - 1)
      dispatchNext()
    }
  }

  const middleware = (req: Request, res: Response, next: NextFunction) => {
    // Si hay cupo de concurrencia disponible, ejecutar inmediatamente
    if (activeCount < maxConcurrent) {
      activeCount++
      const release = createRelease()
      res.once('finish', release)
      res.once('close', release)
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

    let executed = false
    let timedOut = false
    let clientClosed = false

    const cleanupQueue = () => {
      const index = queue.indexOf(execute)
      if (index !== -1) queue.splice(index, 1)
    }

    // Si el cliente cierra/aborta la conexión mientras espera en la cola, sacarlo de la cola
    const onClientClose = () => {
      if (executed) return
      clientClosed = true
      clearTimeout(timer)
      cleanupQueue()
    }

    req.once('close', onClientClose)

    // Encolar la petición y configurar timeout
    const timer = setTimeout(() => {
      if (executed || clientClosed) return
      timedOut = true
      req.removeListener('close', onClientClose)
      cleanupQueue()
      res.setHeader('Retry-After', '1')
      return res.status(503).json({
        error: `Tiempo de espera excedido en cola de ${resourceName}. Intente de nuevo.`,
      })
    }, timeoutMs)

    const execute = () => {
      if (timedOut || clientClosed) {
        activeCount = Math.max(0, activeCount - 1)
        dispatchNext()
        return
      }

      executed = true
      clearTimeout(timer)
      req.removeListener('close', onClientClose)

      const release = createRelease()
      res.once('finish', release)
      res.once('close', release)
      next()
    }

    queue.push(execute)
  }

  middleware.getActiveCount = () => activeCount
  middleware.getQueueLength = () => queue.length

  return middleware
}

export const feedConcurrencyLimiter = createConcurrencyLimiter({
  maxConcurrent: 15, // Alineado con el pooler de PostgreSQL
  maxQueue: 100,
  timeoutMs: 5000,
  resourceName: 'feed',
})
