import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  ObtenerAnimesPopulares,
  ObtenerAnimesEnEmision,
  LimpiarSinopsisAnimes,
} from '../application/usecases/anime/AnimeCatalogUseCases'

describe('AnimeCatalogUseCases', () => {
  let animeServiceMock: any
  let animeRepoMock: any
  let animeCacheMock: any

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
      const useCase = new ObtenerAnimesPopulares(animeServiceMock, animeRepoMock)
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
      const useCase = new ObtenerAnimesPopulares(animeServiceMock, animeRepoMock)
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
      const useCase = new ObtenerAnimesEnEmision(animeServiceMock, animeRepoMock)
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
      const useCase = new LimpiarSinopsisAnimes(animeRepoMock, animeCacheMock)
      animeRepoMock.limpiarSinopsisTodas.mockResolvedValueOnce(['10', '20'])

      const res = await useCase.execute()

      expect(animeRepoMock.limpiarSinopsisTodas).toHaveBeenCalled()
      expect(animeCacheMock.delete).toHaveBeenCalledWith('detalle_exec_10')
      expect(animeCacheMock.delete).toHaveBeenCalledWith('detalle_exec_20')
      expect(res.message).toContain('2 animes actualizados')
    })
  })
})
