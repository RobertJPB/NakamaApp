import { Request, Response, NextFunction } from 'express'
import { logger } from '../../config/logger'

import { DomainError } from '../../domain/errors/DomainError'

export const errorMiddleware = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof DomainError) {
    logger.warn({ err }, err.message)
    return res.status(err.statusCode).json({ error: err.message })
  }

  // Error de parseo de JSON en body-parser/express.json()
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400 &&
    'body' in err
  ) {
    logger.warn({ err }, 'JSON payload inválido')
    return res.status(400).json({ error: 'JSON inválido en el cuerpo de la petición' })
  }

  // Errores de Prisma de clave duplicada (P2002) y registro no encontrado (P2025)
  const prismaCode = (err as { code?: string })?.code
  if (prismaCode === 'P2002') {
    logger.warn({ err }, 'Conflicto de unicidad en base de datos (P2002)')
    return res.status(409).json({ error: 'Conflicto: ya existe un registro con esos datos' })
  }

  if (prismaCode === 'P2025') {
    logger.warn({ err }, 'Registro no encontrado en base de datos (P2025)')
    return res.status(404).json({ error: 'El recurso solicitado no fue encontrado' })
  }

  logger.error({ err }, 'Error interno del servidor')
  res.status(500).json({ error: 'Error interno del servidor' })
}
