import { Request, Response, NextFunction } from 'express'
import { logger } from '../../config/logger'

import { AppError } from '../../domain/errors/AppError'

export const errorMiddleware = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    logger.warn({ err }, err.message)
    return res.status(err.statusCode).json({ error: err.message })
  }

  logger.error({ err }, 'Error interno del servidor')
  res.status(500).json({ error: 'Error interno del servidor' })
}
