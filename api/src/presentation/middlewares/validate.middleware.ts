import { Request, Response, NextFunction } from 'express'
import { z, ZodSchema } from 'zod'

export const emptySchema = z.any();

export const validate =
  (schema: ZodSchema) => {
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
