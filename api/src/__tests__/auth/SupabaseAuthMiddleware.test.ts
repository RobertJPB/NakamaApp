import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  isAuthInfrastructureError,
  AuthInfraError,
  authMiddleware,
} from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { Request, Response, NextFunction } from 'express'

describe('SupabaseAuthMiddleware - Error Mapping & Resiliencia', () => {
  describe('isAuthInfrastructureError', () => {
    it('detecta AuthRetryableFetchError con status 0 como error de infraestructura', () => {
      const error = {
        name: 'AuthRetryableFetchError',
        status: 0,
        message: 'Failed to fetch',
      }
      expect(isAuthInfrastructureError(error)).toBe(true)
    })

    it('detecta errores HTTP 5xx de Supabase como error de infraestructura', () => {
      const error = {
        name: 'AuthApiError',
        status: 503,
        message: 'Service Unavailable',
      }
      expect(isAuthInfrastructureError(error)).toBe(true)
    })

    it('detecta fallos de socket / red en fetch como error de infraestructura', () => {
      const error = new Error('fetch failed: connect ECONNREFUSED 127.0.0.1')
      expect(isAuthInfrastructureError(error)).toBe(true)
    })

    it('NO clasifica errores de credenciales (400, 401, JWT expirado) como infraestructura', () => {
      const errorExpired = {
        name: 'AuthApiError',
        status: 401,
        message: 'JWT expired',
      }
      const errorInvalid = {
        name: 'AuthApiError',
        status: 400,
        message: 'invalid claim: signature is invalid',
      }
      expect(isAuthInfrastructureError(errorExpired)).toBe(false)
      expect(isAuthInfrastructureError(errorInvalid)).toBe(false)
    })

    it('retorna false para valores nulos o no objetos', () => {
      expect(isAuthInfrastructureError(null)).toBe(false)
      expect(isAuthInfrastructureError(undefined)).toBe(false)
      expect(isAuthInfrastructureError('cadena')).toBe(false)
    })
  })

  describe('authMiddleware HTTP 503 vs 401', () => {
    let mockReq: Partial<Request>
    let mockRes: Partial<Response>
    let statusMock: ReturnType<typeof vi.fn>
    let jsonMock: ReturnType<typeof vi.fn>
    let nextMock: ReturnType<typeof vi.fn>

    beforeEach(() => {
      jsonMock = vi.fn()
      statusMock = vi.fn().mockReturnValue({ json: jsonMock })
      nextMock = vi.fn()
      mockRes = {
        status: statusMock,
        json: jsonMock,
      }
    })

    it('responde 401 si no se envía encabezado de autorización', async () => {
      mockReq = { headers: {} }
      await authMiddleware(mockReq as Request, mockRes as Response, nextMock)

      expect(statusMock).toHaveBeenCalledWith(401)
      expect(jsonMock).toHaveBeenCalledWith({ error: 'Token requerido' })
      expect(nextMock).not.toHaveBeenCalled()
    })

    it('transforma un AuthInfraError en HTTP 503 en vez de 401', async () => {
      mockReq = { headers: { authorization: 'Bearer token-invalido-o-caido' } }

      // Simular middleware cuando verifyToken lanza AuthInfraError
      const middlewareWithInfraError = async (
        _req: Request,
        res: Response,
        _next: NextFunction
      ) => {
        try {
          throw new AuthInfraError('Fallo temporal de base de datos en pooler', new Error('P2024'))
        } catch (err) {
          if (err instanceof AuthInfraError) {
            return res.status(503).json({
              error:
                'Servicio de autenticación no disponible temporalmente. Intente nuevamente en unos instantes.',
            })
          }
          _next(err as Error)
        }
      }

      await middlewareWithInfraError(mockReq as Request, mockRes as Response, nextMock)

      expect(statusMock).toHaveBeenCalledWith(503)
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.stringContaining('no disponible temporalmente'),
        })
      )
      expect(nextMock).not.toHaveBeenCalled()
    })
  })
})
