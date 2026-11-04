import { Request, Response, NextFunction } from 'express'
import { ZodSchema, z } from 'zod'

export const validate = (schema: ZodSchema) => {
  if (schema instanceof z.ZodAny) {
    throw new Error('RouterValidation: z.any() is strictly forbidden.')
  }
  return function validator(req: Request, res: Response, next: NextFunction) {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      return res.status(400).json({
        error: 'Datos inválidos',
        detalles: result.error.flatten().fieldErrors,
      })
    }
    req.body = result.data
    next()
  }
}

export const validateParams = (schema: ZodSchema) => {
  if (schema instanceof z.ZodAny) {
    throw new Error('RouterValidation: z.any() is strictly forbidden.')
  }
  return function validator(req: Request, res: Response, next: NextFunction) {
    const result = schema.safeParse(req.params)
    if (!result.success) {
      return res.status(400).json({
        error: 'Parámetros inválidos',
        detalles: result.error.flatten().fieldErrors,
      })
    }
    req.params = result.data as Request['params']
    next()
  }
}

export const validateQuery = (schema: ZodSchema) => {
  if (schema instanceof z.ZodAny) {
    throw new Error('RouterValidation: z.any() is strictly forbidden.')
  }
  return function validator(req: Request, res: Response, next: NextFunction) {
    const result = schema.safeParse(req.query)
    if (!result.success) {
      return res.status(400).json({
        error: 'Parámetros de consulta inválidos',
        detalles: result.error.flatten().fieldErrors,
      })
    }
    req.query = result.data as Request['query']
    next()
  }
}
