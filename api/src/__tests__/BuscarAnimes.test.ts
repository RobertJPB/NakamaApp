import { describe, it, expect, vi, beforeEach } from 'vitest'
import { BuscarAnimes } from '../application/usecases/anime/BuscarAnimes'

import { IAnimeRepository } from '../domain/repositories/IAnimeRepository'
import { IAnimeExternalService } from '../application/interfaces/IAnimeExternalService'
import { createMock } from './testHelpers'

describe('BuscarAnimes', () => {
  let animeRepoMock: {
    enriquecerConCalificaciones: ReturnType<typeof vi.fn>
    findMany: ReturnType<typeof vi.fn>
  }
  let animeServiceMock: {
    buscarAnimes: ReturnType<typeof vi.fn>
    buscarMangas: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    vi.clearAllMocks()
    animeRepoMock = {
      enriquecerConCalificaciones: vi.fn(),
      findMany: vi.fn(),
    }
    animeServiceMock = {
      buscarAnimes: vi.fn(),
      buscarMangas: vi.fn(),
    }
  })

  it('busca e intercala animes y mangas cuando hay filtro de busqueda', async () => {
    const useCase = new BuscarAnimes(
      createMock<IAnimeRepository>(animeRepoMock),
      createMock<IAnimeExternalService>(animeServiceMock)
    )
    animeServiceMock.buscarAnimes.mockResolvedValueOnce({
      animes: [{ externalId: 'a1', titulo: 'Anime 1' }],
      pageInfo: { total: 1 },
    })
    animeServiceMock.buscarMangas.mockResolvedValueOnce({
      mangas: [{ externalId: 'm1', titulo: 'Manga 1' }],
    })

    const result = await useCase.execute({ busqueda: 'Naruto' }, 1, 10)

    expect(animeServiceMock.buscarAnimes).toHaveBeenCalledWith('Naruto', 1, 5)
    expect(animeServiceMock.buscarMangas).toHaveBeenCalledWith('Naruto', 1, 5)
    expect(animeRepoMock.enriquecerConCalificaciones).toHaveBeenCalled()
    expect((result as { animes: unknown[] }).animes).toEqual([
      { externalId: 'a1', titulo: 'Anime 1' },
      { externalId: 'm1', titulo: 'Manga 1' },
    ])
  })

  it('busca directamente en repo cuando no hay filtro de busqueda por texto', async () => {
    const useCase = new BuscarAnimes(
      createMock<IAnimeRepository>(animeRepoMock),
      createMock<IAnimeExternalService>(animeServiceMock)
    )
    animeRepoMock.findMany.mockResolvedValueOnce([{ externalId: 'a2', titulo: 'Anime 2' }])

    const result = await useCase.execute({ genero: 'Action' }, 1, 20)

    expect(animeRepoMock.findMany).toHaveBeenCalledWith({ genero: 'Action' }, 1, 20)
    expect(animeRepoMock.enriquecerConCalificaciones).toHaveBeenCalled()
    expect(result).toHaveLength(1)
  })
})
