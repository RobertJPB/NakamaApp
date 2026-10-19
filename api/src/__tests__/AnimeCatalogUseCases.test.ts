import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  ObtenerAnimesPopulares,
  ObtenerAnimesEnEmision,
  LimpiarSinopsisAnimes,
} from '../application/usecases/anime/AnimeCatalogUseCases'
import { createMock } from './testHelpers'
import type { IAnimeExternalService } from '../application/interfaces/IAnimeExternalService'
import type { IAnimeRepository } from '../domain/repositories/IAnimeRepository'
import type { ICache } from '../domain/cache/ICache'

describe('AnimeCatalogUseCases', () => {
  let animeServiceMock: {
    obtenerPopulares: ReturnType<typeof vi.fn>
    obtenerEnEmision: ReturnType<typeof vi.fn>
  }
  let animeRepoMock: {
    enriquecerConCalificaciones: ReturnType<typeof vi.fn>
    limpiarSinopsisTodas: ReturnType<typeof vi.fn>
  }
  let animeCacheMock: {
    delete: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    vi.clearAllMocks()
    animeServiceMock = {
      obtenerPopulares: vi.fn(),
      obtenerEnEmision: vi.fn(),
    }
    animeRepoMock = {
      enriquecerConCalificaciones: vi.fn(),
      limpiarSinopsisTodas: vi.fn(),
    }
    animeCacheMock = {
      delete: vi.fn(),
    }
  })

  describe('ObtenerAnimesPopulares', () => {
    it('obtiene populares con objeto de opciones y enriquece calificaciones', async () => {
      const useCase = new ObtenerAnimesPopulares(
        createMock<IAnimeExternalService>(animeServiceMock),
        createMock<IAnimeRepository>(animeRepoMock)
      )
      const mockResult = [{ externalId: '10', titulo: 'Naruto' }]
      animeServiceMock.obtenerPopulares.mockResolvedValueOnce(mockResult)

      const res = await useCase.execute({
        page: 2,
        perPage: 10,
        genero: 'Action',
        anio: 2024,
      })

      expect(animeServiceMock.obtenerPopulares).toHaveBeenCalledWith(
        2,
        10,
        'Action',
        2024,
        undefined,
        undefined,
        undefined
      )
      expect(animeRepoMock.enriquecerConCalificaciones).toHaveBeenCalledWith(mockResult)
      expect(res).toEqual(mockResult)
    })

    it('obtiene populares pasando número de página directamente', async () => {
      const useCase = new ObtenerAnimesPopulares(
        createMock<IAnimeExternalService>(animeServiceMock),
        createMock<IAnimeRepository>(animeRepoMock)
      )
      animeServiceMock.obtenerPopulares.mockResolvedValueOnce([])

      const res = await useCase.execute(3, 15)

      expect(animeServiceMock.obtenerPopulares).toHaveBeenCalledWith(
        3,
        15,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined
      )
      expect(animeRepoMock.enriquecerConCalificaciones).not.toHaveBeenCalled()
      expect(res).toEqual([])
    })
  })

  describe('ObtenerAnimesEnEmision', () => {
    it('obtiene animes en emisión y enriquece calificaciones', async () => {
      const useCase = new ObtenerAnimesEnEmision(
        createMock<IAnimeExternalService>(animeServiceMock),
        createMock<IAnimeRepository>(animeRepoMock)
      )
      const mockResult = [{ externalId: '20', titulo: 'One Piece' }]
      animeServiceMock.obtenerEnEmision.mockResolvedValueOnce(mockResult)

      const res = await useCase.execute({ page: 1, perPage: 20 })

      expect(animeServiceMock.obtenerEnEmision).toHaveBeenCalledWith(1, 20)
      expect(animeRepoMock.enriquecerConCalificaciones).toHaveBeenCalledWith(mockResult)
      expect(res).toEqual(mockResult)
    })
  })

  describe('LimpiarSinopsisAnimes', () => {
    it('limpia sinopsis en repo e invalida caché', async () => {
      const useCase = new LimpiarSinopsisAnimes(
        createMock<IAnimeRepository>(animeRepoMock),
        createMock<ICache>(animeCacheMock)
      )
      animeRepoMock.limpiarSinopsisTodas.mockResolvedValueOnce(['10', '20'])

      const res = await useCase.execute()

      expect(animeRepoMock.limpiarSinopsisTodas).toHaveBeenCalled()
      expect(animeCacheMock.delete).toHaveBeenCalledWith('detalle_exec_10')
      expect(animeCacheMock.delete).toHaveBeenCalledWith('detalle_exec_20')
      expect(res.message).toContain('2 animes actualizados')
    })
  })
})
