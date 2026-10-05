import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Request, Response } from 'express'
import { ResenaController } from '../ResenaController'
import { IResenaRepository } from '../../../../domain/repositories/IResenaRepository'
import { AuthRequest } from '../../../../infrastructure/auth/SupabaseAuthMiddleware'

describe('ResenaController', () => {
  let controller: ResenaController
  let mockResenaRepo: any
  let req: Partial<AuthRequest>
  let res: Partial<Response>
  let next: any

  beforeEach(() => {
    mockResenaRepo = {
      findRecientes: vi.fn(),
      buscar: vi.fn(),
      findByAnimePaginado: vi.fn(),
      findByUsuarioPublicas: vi.fn(),
    }

    controller = new ResenaController(
      {} as any, // obtenerDetalleAnime
      {} as any, // animeDataService
      {} as any, // crearResena
      {} as any, // logrosUseCases
      {} as any, // crearResenaPersonaje
      mockResenaRepo,
      {} as any, // eliminarResena
      {} as any, // animeCache
      {} as any, // editarResena
      {} as any  // toggleLikeResena
    )

    req = {}
    res = {
      json: vi.fn(),
      status: vi.fn().mockReturnThis()
    }
    next = vi.fn()
  })

  it('recientes - debe llamar a resenaRepo.findRecientes', async () => {
    req.query = { limit: '5' }
    const resenasFake = [{ id: '1' }]
    mockResenaRepo.findRecientes.mockResolvedValue(resenasFake)

    await controller.recientes(req as AuthRequest, res as Response, next)

    expect(mockResenaRepo.findRecientes).toHaveBeenCalledWith(5)
    expect(res.json).toHaveBeenCalledWith(resenasFake)
    expect(next).not.toHaveBeenCalled()
  })

  it('buscar - debe llamar a resenaRepo.buscar si query >= 2 chars', async () => {
    req.query = { q: 'naruto' }
    const resenasFake = [{ id: '1' }]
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
