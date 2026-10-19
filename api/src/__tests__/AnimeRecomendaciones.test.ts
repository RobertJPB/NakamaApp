import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ObtenerRecomendaciones } from '../application/usecases/anime/ObtenerRecomendaciones'
import { createMock } from './testHelpers'
import type { IResenaRepository } from '../domain/repositories/IResenaRepository'
import type { IAnimeExternalService } from '../application/interfaces/IAnimeExternalService'

describe('ObtenerRecomendaciones', () => {
  let mockResenaRepo: { findByUsuario: ReturnType<typeof vi.fn> }
  let mockAnimeService: { obtenerPopulares: ReturnType<typeof vi.fn> }
  let useCase: ObtenerRecomendaciones

  beforeEach(() => {
    mockResenaRepo = {
      findByUsuario: vi.fn(),
    }
    mockAnimeService = {
      obtenerPopulares: vi.fn(),
    }
    useCase = new ObtenerRecomendaciones(
      createMock<IResenaRepository>(mockResenaRepo),
      createMock<IAnimeExternalService>(mockAnimeService)
    )
  })

  it('devuelve populares si el usuario no tiene reseñas con calificación >= 7', async () => {
    mockResenaRepo.findByUsuario.mockResolvedValueOnce([
      { animeId: 'a1', calificacion: 5 },
      { animeId: 'a2', calificacion: 6 },
    ])
    mockAnimeService.obtenerPopulares.mockResolvedValueOnce([{ id: 'pop-1' }, { id: 'pop-2' }])

    const result = await useCase.execute('u1')
    expect(result).toHaveLength(2)
    expect(mockAnimeService.obtenerPopulares).toHaveBeenCalledWith(1, 10)
  })

  it('filtra animes ya vistos/reseñados y devuelve máximo 10 recomendaciones', async () => {
    mockResenaRepo.findByUsuario.mockResolvedValueOnce([
      { animeId: 'seen-1', calificacion: 9 },
      { animeId: 'seen-2', calificacion: 8 },
    ])
    const populares = Array.from({ length: 15 }, (_, i) => ({
      id: i === 0 ? 'seen-1' : `anime-${i}`,
      externalId: i === 1 ? 'seen-2' : `ext-${i}`,
    }))
    mockAnimeService.obtenerPopulares.mockResolvedValueOnce(populares)

    const result = await useCase.execute('u1')
    expect(result).toHaveLength(10)
    expect(result.some((a: { id?: string }) => a.id === 'seen-1')).toBe(false)
    expect(result.some((a: { externalId?: string }) => a.externalId === 'seen-2')).toBe(false)
  })
})
