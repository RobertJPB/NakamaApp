import { Response, NextFunction } from 'express'
import { AuthRequest } from './SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { usuarioRepo } from '../container/repositories'

export const requireRole = (allowedRoles: ('ADMIN' | 'MOD' | 'USER')[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) {
        throw new DomainError('No autenticado', 401)
      }

      const usuario = await usuarioRepo.findByIdRaw(req.userId)
      if (!usuario) {
        throw new DomainError('Usuario no encontrado', 404)
      }

      if (!allowedRoles.includes(usuario.role as 'ADMIN' | 'MOD' | 'USER')) {
        throw new DomainError('No tienes permisos suficientes para realizar esta acción', 403)
      }

      next()
    } catch (error) {
      next(error)
    }
  }
}

export const isAdmin = requireRole(['ADMIN'])
export const isModOrAdmin = requireRole(['ADMIN', 'MOD'])
