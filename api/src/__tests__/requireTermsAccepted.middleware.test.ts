import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Response } from 'express'
import { createRequireTermsAccepted } from '../presentation/middlewares/requireTermsAccepted.middleware'
import { AuthRequest } from '../infrastructure/auth/SupabaseAuthMiddleware'
import { CURRENT_TERMS_VERSION } from '../config/legal'

describe('requireTermsAccepted middleware', () => {
  let mockReq: Partial<AuthRequest>
  let mockRes: Partial<Response>
  let statusMock: ReturnType<typeof vi.fn>
  let jsonMock: ReturnType<typeof vi.fn>
  let nextMock: ReturnType<typeof vi.fn>
  let mockGetUsuario: { execute: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    jsonMock = vi.fn()
    statusMock = vi.fn().mockReturnValue({ json: jsonMock })
    nextMock = vi.fn()
    mockRes = {
      status: statusMock,
      json: jsonMock,
    }
    mockGetUsuario = {
      execute: vi.fn(),
    }
  })

  it('permite métodos seguros (GET, HEAD, OPTIONS) sin comprobación', async () => {
    const middleware = createRequireTermsAccepted(mockGetUsuario)
    mockReq = { method: 'GET', userId: 'user-1' }

    await middleware(mockReq as AuthRequest, mockRes as Response, nextMock)

    expect(nextMock).toHaveBeenCalled()
    expect(mockGetUsuario.execute).not.toHaveBeenCalled()
  })

  it('permite solicitudes sin userId sin comprobación (rutas no autenticadas)', async () => {
    const middleware = createRequireTermsAccepted(mockGetUsuario)
    mockReq = { method: 'POST' }

    await middleware(mockReq as AuthRequest, mockRes as Response, nextMock)

    expect(nextMock).toHaveBeenCalled()
    expect(mockGetUsuario.execute).not.toHaveBeenCalled()
  })

  it('usa req.terminosValidos precalculado en memoria cuando es true sin consultar la base', async () => {
    const middleware = createRequireTermsAccepted(mockGetUsuario)
    mockReq = { method: 'POST', userId: 'user-1', terminosValidos: true }

    await middleware(mockReq as AuthRequest, mockRes as Response, nextMock)

    expect(nextMock).toHaveBeenCalled()
    expect(mockGetUsuario.execute).not.toHaveBeenCalled()
    expect(statusMock).not.toHaveBeenCalled()
  })

  it('bloquea con 403 TERMINOS_PENDIENTES cuando req.terminosValidos es false sin consultar la base', async () => {
    const middleware = createRequireTermsAccepted(mockGetUsuario)
    mockReq = { method: 'POST', userId: 'user-1', terminosValidos: false }

    await middleware(mockReq as AuthRequest, mockRes as Response, nextMock)

    expect(statusMock).toHaveBeenCalledWith(403)
    expect(jsonMock).toHaveBeenCalledWith({
      error: 'TERMINOS_PENDIENTES',
      message: 'Debes aceptar los Términos y Condiciones vigentes antes de realizar esta acción.',
      terminosVersion: CURRENT_TERMS_VERSION,
    })
    expect(nextMock).not.toHaveBeenCalled()
    expect(mockGetUsuario.execute).not.toHaveBeenCalled()
  })

  it('hace fallback a getUsuario cuando req.terminosValidos no está definido y da paso si son válidos', async () => {
    mockGetUsuario.execute.mockResolvedValue({
      terminosVersion: CURRENT_TERMS_VERSION,
      edadConfirmada: true,
    })
    const middleware = createRequireTermsAccepted(mockGetUsuario)
    mockReq = { method: 'POST', userId: 'user-1' }

    await middleware(mockReq as AuthRequest, mockRes as Response, nextMock)

    expect(mockGetUsuario.execute).toHaveBeenCalledWith('user-1')
    expect(nextMock).toHaveBeenCalled()
    expect(statusMock).not.toHaveBeenCalled()
  })

  it('bloquea con 403 cuando el usuario tiene una versión desactualizada de términos', async () => {
    mockGetUsuario.execute.mockResolvedValue({
      terminosVersion: 'v0.9.0',
      edadConfirmada: true,
    })
    const middleware = createRequireTermsAccepted(mockGetUsuario)
    mockReq = { method: 'POST', userId: 'user-1' }

    await middleware(mockReq as AuthRequest, mockRes as Response, nextMock)

    expect(statusMock).toHaveBeenCalledWith(403)
    expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({ error: 'TERMINOS_PENDIENTES' }))
    expect(nextMock).not.toHaveBeenCalled()
  })

  it('bloquea con 403 cuando edadConfirmada es false', async () => {
    mockGetUsuario.execute.mockResolvedValue({
      terminosVersion: CURRENT_TERMS_VERSION,
      edadConfirmada: false,
    })
    const middleware = createRequireTermsAccepted(mockGetUsuario)
    mockReq = { method: 'POST', userId: 'user-1' }

    await middleware(mockReq as AuthRequest, mockRes as Response, nextMock)

    expect(statusMock).toHaveBeenCalledWith(403)
    expect(nextMock).not.toHaveBeenCalled()
  })

  it('bloquea con 403 cuando getUsuario devuelve null', async () => {
    mockGetUsuario.execute.mockResolvedValue(null)
    const middleware = createRequireTermsAccepted(mockGetUsuario)
    mockReq = { method: 'POST', userId: 'user-1' }

    await middleware(mockReq as AuthRequest, mockRes as Response, nextMock)

    expect(statusMock).toHaveBeenCalledWith(403)
    expect(nextMock).not.toHaveBeenCalled()
  })

  it('delega excepciones inesperadas a next(err)', async () => {
    const error = new Error('Database connection failed')
    mockGetUsuario.execute.mockRejectedValue(error)
    const middleware = createRequireTermsAccepted(mockGetUsuario)
    mockReq = { method: 'POST', userId: 'user-1' }

    await middleware(mockReq as AuthRequest, mockRes as Response, nextMock)

    expect(nextMock).toHaveBeenCalledWith(error)
  })
})
