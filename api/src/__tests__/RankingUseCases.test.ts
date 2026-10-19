import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ObtenerRanking } from '../application/usecases/ranking/ObtenerRanking'
import { createMock } from './testHelpers'
import type { IAnimeRepository } from '../domain/repositories/IAnimeRepository'
import type { IRankingRepository } from '../domain/repositories/IRankingRepository'

describe('ObtenerRanking', () => {
  let animeRepoMock: {
    getRanking: ReturnType<typeof vi.fn>
    getRankingTemporada: ReturnType<typeof vi.fn>
    getRankingMasVistos: ReturnType<typeof vi.fn>
    getRankingMasGustados: ReturnType<typeof vi.fn>
  }
  let rankingRepoMock: {
    getRankingGlobal: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    vi.clearAllMocks()
    animeRepoMock = {
      getRanking: vi.fn(),
      getRankingTemporada: vi.fn(),
      getRankingMasVistos: vi.fn(),
      getRankingMasGustados: vi.fn(),
    }
    rankingRepoMock = {
      getRankingGlobal: vi.fn(),
    }
  })

  it('obtiene ranking global delegando a rankingRepo', async () => {
    const useCase = new ObtenerRanking(
      createMock<IAnimeRepository>(animeRepoMock),
      createMock<IRankingRepository>(rankingRepoMock)
    )
    rankingRepoMock.getRankingGlobal.mockResolvedValueOnce([{ id: '1', titulo: 'FMA' }])

    const res = await useCase.execute({ tipo: 'global', limit: 25 })

    expect(rankingRepoMock.getRankingGlobal).toHaveBeenCalledWith(25)
    expect(res).toEqual([{ id: '1', titulo: 'FMA' }])
  })

  it('obtiene ranking de temporada delegando a animeRepo', async () => {
    const useCase = new ObtenerRanking(
      createMock<IAnimeRepository>(animeRepoMock),
      createMock<IRankingRepository>(rankingRepoMock)
    )
    animeRepoMock.getRankingTemporada.mockResolvedValueOnce([{ id: '2' }])

    const res = await useCase.execute({ tipo: 'temporada' })

    expect(animeRepoMock.getRankingTemporada).toHaveBeenCalled()
    expect(res).toEqual([{ id: '2' }])
  })

  it('obtiene ranking mas vistos y mas gustados', async () => {
    const useCase = new ObtenerRanking(
      createMock<IAnimeRepository>(animeRepoMock),
      createMock<IRankingRepository>(rankingRepoMock)
    )
    animeRepoMock.getRankingMasVistos.mockResolvedValueOnce(['visto'])
    animeRepoMock.getRankingMasGustados.mockResolvedValueOnce(['gustado'])

    const r1 = await useCase.execute({ tipo: 'mas-vistos', limit: 10 })
    const r2 = await useCase.execute({ tipo: 'mas-gustados', limit: 10 })

    expect(r1).toEqual(['visto'])
    expect(r2).toEqual(['gustado'])
  })
})
