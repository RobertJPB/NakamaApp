import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ToggleLikeResena } from '../application/usecases/resena/ToggleLikeResena'
import { ListarReportes } from '../application/usecases/reporte/ListarReportes'
import { ResolverReporte } from '../application/usecases/reporte/ResolverReporte'
import { createMock } from './testHelpers'
import type { IResenaRepository } from '../domain/repositories/IResenaRepository'
import type { IEventBus } from '../domain/events/IEventBus'
import type { IReporteRepository } from '../domain/repositories/IReporteRepository'
import type { IUsuarioRepository } from '../domain/repositories/IUsuarioRepository'

describe('ToggleLikeResena', () => {
  let mockResenaRepo: {
    findById: ReturnType<typeof vi.fn>
    toggleLike: ReturnType<typeof vi.fn>
  }
  let mockEventBus: {
    publish: ReturnType<typeof vi.fn>
    subscribe: ReturnType<typeof vi.fn>
  }
  let useCase: ToggleLikeResena

  beforeEach(() => {
    mockResenaRepo = {
      findById: vi.fn(),
      toggleLike: vi.fn(),
    }
    mockEventBus = {
      publish: vi.fn().mockResolvedValue(undefined),
      subscribe: vi.fn(),
    }
    useCase = new ToggleLikeResena(
      createMock<IResenaRepository>(mockResenaRepo),
      createMock<IEventBus>(mockEventBus)
    )
  })

  it('lanza DomainError 404 si la reseña no existe', async () => {
    mockResenaRepo.findById.mockResolvedValueOnce(null)
    await expect(useCase.execute({ usuarioId: 'u1', resenaId: 'r-404' })).rejects.toMatchObject({
      statusCode: 404,
    })
  })

  it('hace toggle like y publica evento si la acción fue liked y no es autorresena', async () => {
    mockResenaRepo.findById.mockResolvedValueOnce({ id: 'r1', usuarioId: 'autor-1' })
    mockResenaRepo.toggleLike.mockResolvedValueOnce({ accion: 'liked' })

    const res = await useCase.execute({ usuarioId: 'u-liker', resenaId: 'r1' })
    expect(res.accion).toBe('liked')
    expect(mockEventBus.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: 'resena.likeada',
        resenaId: 'r1',
        autorId: 'autor-1',
        usuarioId: 'u-liker',
      })
    )
  })

  it('no publica evento si la acción fue unliked o si el autor se likeó a sí mismo', async () => {
    mockResenaRepo.findById.mockResolvedValueOnce({ id: 'r1', usuarioId: 'autor-1' })
    mockResenaRepo.toggleLike.mockResolvedValueOnce({ accion: 'liked' })

    await useCase.execute({ usuarioId: 'autor-1', resenaId: 'r1' })
    expect(mockEventBus.publish).not.toHaveBeenCalled()
  })
})

describe('ListarReportes', () => {
  let mockReporteRepo: {
    findAll: ReturnType<typeof vi.fn>
  }
  let mockUsuarioRepo: {
    findById: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    mockReporteRepo = {
      findAll: vi.fn(),
    }
    mockUsuarioRepo = {
      findById: vi.fn(),
    }
  })

  it('rechaza con 403 si adminId no tiene rol ADMIN o MOD', async () => {
    mockUsuarioRepo.findById.mockResolvedValueOnce({ id: 'u1', role: 'USER' })
    const useCase = new ListarReportes(
      createMock<IReporteRepository>(mockReporteRepo),
      createMock<IUsuarioRepository>(mockUsuarioRepo)
    )

    await expect(useCase.execute({ adminId: 'u1' })).rejects.toMatchObject({ statusCode: 403 })
  })

  it('devuelve reportes filtrados por estado para administradores', async () => {
    mockUsuarioRepo.findById.mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN' })
    mockReporteRepo.findAll.mockResolvedValueOnce([{ id: 'rep-1', estado: 'PENDIENTE' }])
    const useCase = new ListarReportes(
      createMock<IReporteRepository>(mockReporteRepo),
      createMock<IUsuarioRepository>(mockUsuarioRepo)
    )

    const result = await useCase.execute({ adminId: 'admin-1', estado: 'PENDIENTE' })
    expect(result).toHaveLength(1)
    expect(mockReporteRepo.findAll).toHaveBeenCalledWith({ estado: 'PENDIENTE' })
  })
})

describe('ResolverReporte', () => {
  let mockReporteRepo: {
    findById: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
  }
  let mockUsuarioRepo: {
    findById: ReturnType<typeof vi.fn>
  }
  let useCase: ResolverReporte

  beforeEach(() => {
    mockReporteRepo = {
      findById: vi.fn(),
      update: vi.fn(),
    }
    mockUsuarioRepo = {
      findById: vi.fn(),
    }
    useCase = new ResolverReporte(
      createMock<IReporteRepository>(mockReporteRepo),
      createMock<IUsuarioRepository>(mockUsuarioRepo)
    )
  })

  it('rechaza con 403 si el usuario no es admin/mod', async () => {
    mockUsuarioRepo.findById.mockResolvedValueOnce({ id: 'u-normal', role: 'USER' })
    await expect(
      useCase.execute({
        adminId: 'u-normal',
        reporteId: 'rep-1',
        estado: 'RESUELTO',
      })
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('rechaza con 404 si el reporte no existe', async () => {
    mockUsuarioRepo.findById.mockResolvedValueOnce({ id: 'admin-1', role: 'MOD' })
    mockReporteRepo.findById.mockResolvedValueOnce(null)

    await expect(
      useCase.execute({
        adminId: 'admin-1',
        reporteId: 'rep-notfound',
        estado: 'RESUELTO',
      })
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('actualiza el reporte y asigna el admin que lo resolvió', async () => {
    mockUsuarioRepo.findById.mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN' })
    mockReporteRepo.findById.mockResolvedValueOnce({ id: 'rep-1', estado: 'PENDIENTE' })
    mockReporteRepo.update.mockResolvedValueOnce({
      id: 'rep-1',
      estado: 'RESUELTO',
      resueltoPorId: 'admin-1',
      notasAdmin: 'Sancionado',
    })

    const res = await useCase.execute({
      adminId: 'admin-1',
      reporteId: 'rep-1',
      estado: 'RESUELTO',
      notasAdmin: 'Sancionado',
    })

    expect(res.estado).toBe('RESUELTO')
    expect(mockReporteRepo.update).toHaveBeenCalledWith('rep-1', {
      estado: 'RESUELTO',
      resueltoPorId: 'admin-1',
      notasAdmin: 'Sancionado',
    })
  })
})
