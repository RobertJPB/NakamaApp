import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Response } from 'express'
import { ResenaController } from '../ResenaController'
import { AuthRequest } from '../../../infrastructure/auth/SupabaseAuthMiddleware'
import { createMock, mockEntity } from '../../../__tests__/testHelpers'
import { Resena } from '../../../domain/entities/Resena'
import {
  ObtenerResenasRecientes,
  BuscarResenas,
} from '../../../application/usecases/resena/ResenaQueryUseCases'

describe('ResenaController', () => {
  let controller: ResenaController
  let mockObtenerRecientes: { execute: ReturnType<typeof vi.fn> }
  let mockBuscarResenas: { execute: ReturnType<typeof vi.fn> }
  let req: Partial<AuthRequest>
  let res: Partial<Response>
  let next: import('express').NextFunction

  beforeEach(() => {
    mockObtenerRecientes = { execute: vi.fn() }
    mockBuscarResenas = { execute: vi.fn() }

    controller = new ResenaController(
      createMock<ObtenerResenasRecientes>(mockObtenerRecientes),
      createMock<BuscarResenas>(mockBuscarResenas),
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock()
    )

    req = {}
    res = {
      json: vi.fn(),
      status: vi.fn().mockReturnThis(),
    }
    next = vi.fn()
  })

  it('recientes - debe llamar a obtenerResenasRecientes.execute', async () => {
    req.query = { limit: '5' }
    const resenasFake = [mockEntity<Resena>({ id: '1' })]
    mockObtenerRecientes.execute.mockResolvedValue(resenasFake)

    await controller.recientes(req as AuthRequest, res as Response, next)

    expect(mockObtenerRecientes.execute).toHaveBeenCalledWith(5)
    expect(res.json).toHaveBeenCalledWith(resenasFake)
    expect(next).not.toHaveBeenCalled()
  })

  it('buscar - debe llamar a buscarResenas.execute', async () => {
    req.query = { q: 'naruto' }
    const resenasFake = [mockEntity<Resena>({ id: '1' })]
    mockBuscarResenas.execute.mockResolvedValue(resenasFake)

    await controller.buscar(req as AuthRequest, res as Response, next)

    expect(mockBuscarResenas.execute).toHaveBeenCalledWith('naruto')
    expect(res.json).toHaveBeenCalledWith(resenasFake)
  })
})
