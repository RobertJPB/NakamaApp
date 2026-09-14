import { Response, NextFunction } from 'express'
import { AuthRequest } from './SupabaseAuthMiddleware'
import { AppError } from '../../presentation/middlewares/error.middleware'
import { container } from '../container'

export const requireRole = (allowedRoles: ('ADMIN' | 'MOD' | 'USER')[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) {
        throw new AppError('No autenticado', 401)
      }

      const usuario = await container.usuarioRepo.findByIdRaw(req.userId)
      if (!usuario) {
        throw new AppError('Usuario no encontrado', 404)
      }

      if (!allowedRoles.includes(usuario.rol as any)) {
        throw new AppError('No tienes permisos suficientes para realizar esta acción', 403)
      }

      next()
    } catch (error) {
      next(error)
    }
  }
}

export const isAdmin = requireRole(['ADMIN'])
export const isModOrAdmin = requireRole(['ADMIN', 'MOD'])
