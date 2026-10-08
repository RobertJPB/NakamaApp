import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Response } from 'express'
import { ResenaController } from '../ResenaController'
import { AuthRequest } from '../../../infrastructure/auth/SupabaseAuthMiddleware'

describe('ResenaController', () => {
  let controller: ResenaController
  let mockResenaRepo: import('vitest').Mocked<
    import('../../../domain/repositories/IResenaRepository').IResenaRepository
  >
  let req: Partial<AuthRequest>
  let res: Partial<Response>
  let next: import('express').NextFunction

  beforeEach(() => {
    mockResenaRepo = {
      findRecientes: vi.fn(),
      buscar: vi.fn(),
      findByAnimePaginado: vi.fn(),
      findByUsuarioPublicas: vi.fn(),
    } as unknown as import('vitest').Mocked<
      import('../../../domain/repositories/IResenaRepository').IResenaRepository
    >

    controller = new ResenaController(
      {} as never, // obtenerDetalleAnime
      {} as never, // animeDataService
      {} as never, // crearResena
      {} as never, // logrosUseCases
      {} as never, // crearResenaPersonaje
      mockResenaRepo,
      {} as never, // eliminarResena
      {} as never, // animeCache
      {} as never, // editarResena
      {} as never // toggleLikeResena
    )

    req = {}
    res = {
      json: vi.fn(),
      status: vi.fn().mockReturnThis(),
    }
    next = vi.fn()
  })

  it('recientes - debe llamar a resenaRepo.findRecientes', async () => {
    req.query = { limit: '5' }
    const resenasFake = [{ id: '1' }] as never
    mockResenaRepo.findRecientes.mockResolvedValue(resenasFake)

    await controller.recientes(req as AuthRequest, res as Response, next)

    expect(mockResenaRepo.findRecientes).toHaveBeenCalledWith(5)
    expect(res.json).toHaveBeenCalledWith(resenasFake)
    expect(next).not.toHaveBeenCalled()
  })

  it('buscar - debe llamar a resenaRepo.buscar si query >= 2 chars', async () => {
    req.query = { q: 'naruto' }
    const resenasFake = [{ id: '1' }] as never
    mockResenaRepo.buscar.mockResolvedValue(resenasFake)

    await controller.buscar(req as AuthRequest, res as Response, next)

    expect(mockResenaRepo.buscar).toHaveBeenCalledWith('naruto')
    expect(res.json).toHaveBeenCalledWith(resenasFake)
  })

  it('buscar - debe retornar [] si query < 2 chars', async () => {
    req.query = { q: 'a' }

    await controller.buscar(req as AuthRequest, res as Response, next)

    expect(mockResenaRepo.buscar).not.toHaveBeenCalled()
    expect(res.json).toHaveBeenCalledWith([])
  })
})
