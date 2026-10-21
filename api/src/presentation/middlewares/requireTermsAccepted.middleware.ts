import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { CURRENT_TERMS_VERSION } from '../../config/legal'
import { container } from '../../infrastructure/container'

export interface IObtenerUsuarioActualLike {
  execute(userId: string): Promise<{
    terminosVersion?: string | null
    edadConfirmada?: boolean | null
  } | null>
}

/**
 * Middleware factory que bloquea escrituras (POST/PUT/PATCH/DELETE) de usuarios que
 * no han aceptado la versión vigente de los Términos y Condiciones.
 *
 * Responde 403 con un código de error estructurado para que el frontend
 * muestre el modal de re-aceptación en lugar de un mensaje genérico.
 *
 * Solo actúa cuando req.userId está presente (rutas autenticadas).
 * Las solicitudes GET/HEAD/OPTIONS pasan sin restricción.
 */
export function createRequireTermsAccepted(
  getUsuario: IObtenerUsuarioActualLike = container.obtenerUsuarioActual
) {
  return async function requireTermsAccepted(
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
    if (SAFE_METHODS.has(req.method) || !req.userId) {
      return next()
    }

    try {
      // 1. Si authMiddleware ya validó el estado en memoria, evitar consulta redundante a la BD
      if (typeof req.terminosValidos === 'boolean') {
        if (!req.terminosValidos) {
          res.status(403).json({
            error: 'TERMINOS_PENDIENTES',
            message:
              'Debes aceptar los Términos y Condiciones vigentes antes de realizar esta acción.',
            terminosVersion: CURRENT_TERMS_VERSION,
          })
          return
        }
        return next()
      }

      // 2. Fallback cuando req.terminosValidos no esté precalculado (ej: tests unitarios directos)
      const usuario = await getUsuario.execute(req.userId)

      const necesitaReaceptar =
        !usuario ||
        !usuario.terminosVersion ||
        usuario.terminosVersion !== CURRENT_TERMS_VERSION ||
        !usuario.edadConfirmada

      if (necesitaReaceptar) {
        res.status(403).json({
          error: 'TERMINOS_PENDIENTES',
          message:
            'Debes aceptar los Términos y Condiciones vigentes antes de realizar esta acción.',
          terminosVersion: CURRENT_TERMS_VERSION,
        })
        return
      }

      next()
    } catch (err) {
      next(err)
    }
  }
}

export const requireTermsAccepted = createRequireTermsAccepted()
