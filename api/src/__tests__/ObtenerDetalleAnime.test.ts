import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ObtenerDetalleAnime } from '../application/usecases/anime/ObtenerDetalleAnime'
import { createMock } from './testHelpers'
import type { IAnimeRepository } from '../domain/repositories/IAnimeRepository'
import type { IAnimeExternalService } from '../application/interfaces/IAnimeExternalService'
import type { IResenaRepository } from '../domain/repositories/IResenaRepository'
import type { IListaRepository } from '../domain/repositories/IListaRepository'
import type { ICache } from '../domain/cache/ICache'
import type { AnimeDetalleCompletoDTO } from '../application/dto/anime/AnimeDetalleDTO'

describe('ObtenerDetalleAnime', () => {
  let mockAnimeRepo: {
    findByExternalId: ReturnType<typeof vi.fn>
    upsert: ReturnType<typeof vi.fn>
  }
  let mockAnimeService: {
    obtenerDetalle: ReturnType<typeof vi.fn>
    obtenerPopulares: ReturnType<typeof vi.fn>
    buscar: ReturnType<typeof vi.fn>
  }
  let mockResenaRepo: {
    findByAnime: ReturnType<typeof vi.fn>
  }
  let mockListaRepo: {
    countByAnimeAndState: ReturnType<typeof vi.fn>
  }
  let mockCache: {
    get: ReturnType<typeof vi.fn>
    set: ReturnType<typeof vi.fn>
  }
  let useCase: ObtenerDetalleAnime

  beforeEach(() => {
    mockAnimeRepo = {
      findByExternalId: vi.fn(),
      upsert: vi.fn(),
    }
    mockAnimeService = {
      obtenerDetalle: vi.fn(),
      obtenerPopulares: vi.fn(),
      buscar: vi.fn(),
    }
    mockResenaRepo = {
      findByAnime: vi.fn().mockResolvedValue([]),
    }
    mockListaRepo = {
      countByAnimeAndState: vi.fn().mockResolvedValue(0),
    }
    mockCache = {
      get: vi.fn().mockResolvedValue(undefined),
      set: vi.fn(),
    }

    useCase = new ObtenerDetalleAnime(
      createMock<IAnimeRepository>(mockAnimeRepo),
      createMock<IAnimeExternalService>(mockAnimeService),
      createMock<IResenaRepository>(mockResenaRepo),
      createMock<IListaRepository>(mockListaRepo),
      createMock<ICache<string, AnimeDetalleCompletoDTO>>(mockCache)
    )
  })

  it('devuelve el anime desde la caché si está disponible', async () => {
    const cachedData = { anime: { id: 'a1', titulo: 'Cached Anime' }, personajes: [] }
    mockCache.get.mockResolvedValueOnce(cachedData)

    const result = await useCase.execute('ext-1')

    expect(result).toEqual(cachedData)
    expect(mockAnimeService.obtenerDetalle).not.toHaveBeenCalled()
  })

  it('quita de la caché los personajes con imagen de relleno', async () => {
    const cachedData = {
      anime: { id: 'a1', titulo: 'Cached Anime' },
      personajes: [
        { nombre: 'Fern', imagenUrl: 'https://shikimori.one/system/characters/original/1.jpg' },
        { nombre: 'Bartender', imagenUrl: 'https://shikimori.one/assets/globals/missing_original.jpg' },
      ],
    }
    mockCache.get.mockResolvedValueOnce(cachedData)

    const result = await useCase.execute('ext-1')

    expect(result.personajes.map((p) => p.nombre)).toEqual(['Fern'])
  })

  it('lanza DomainError 404 si el servicio externo no encuentra el anime', async () => {
    mockAnimeService.obtenerDetalle.mockResolvedValue({ anime: null, personajes: [], generos: [] })

    await expect(useCase.execute('ext-404')).rejects.toMatchObject({ statusCode: 404 })
  })

  it('obtiene el detalle, hace upsert si no existe localmente, cuenta estados y guarda en caché', async () => {
    mockAnimeRepo.findByExternalId.mockResolvedValueOnce(null)
    const datosAnime = {
      id: 'local-1',
      externalId: 'ext-1',
      titulo: 'Naruto',
      sinopsis: 'Historia de un ninja',
      calificacionPromedio: 8.5,
      anio: 2002,
    }
    mockAnimeService.obtenerDetalle.mockResolvedValueOnce({
      anime: { ...datosAnime },
      personajes: [{ id: 'p1', nombre: 'Naruto Uzumaki' }],
      generos: ['Acción', 'Aventura'],
    })
    mockAnimeRepo.upsert.mockResolvedValueOnce({
      ...datosAnime,
      tituloJapones: 'ナルト',
      tituloRomaji: 'Naruto',
      imagenUrl: 'http://img.jpg',
      bannerUrl: 'http://banner.jpg',
      tipo: 'TV',
      estadoEmision: 'Finalizado',
      episodios: 220,
    })
    mockResenaRepo.findByAnime.mockResolvedValueOnce([{ id: 'r1', calificacion: 9 }])
    mockListaRepo.countByAnimeAndState
      .mockResolvedValueOnce(15) // Viendo
      .mockResolvedValueOnce(30) // Por ver
      .mockResolvedValueOnce(50) // Me gusta

    const result = await useCase.execute('ext-1')

    expect(result.anime.titulo).toBe('Naruto')
    expect(result.anime.stats.viendo).toBe(15)
    expect(result.anime.stats.porVer).toBe(30)
    expect(result.anime.stats.favoritos).toBe(50)
    expect(result.personajes).toHaveLength(1)
    expect(mockAnimeRepo.upsert).toHaveBeenCalled()
    expect(mockCache.set).toHaveBeenCalledWith('detalle_exec_ext-1', expect.anything())
  })

  it('mantiene la sinopsis local válida si la sinopsis externa está corrupta o vacía', async () => {
    const localAnime = {
      id: 'local-1',
      externalId: 'ext-1',
      titulo: 'Bleach',
      sinopsis: 'Sinopsis en español perfectamente válida',
      calificacionPromedio: 8.0,
    }
    mockAnimeRepo.findByExternalId.mockResolvedValueOnce(localAnime)
    mockAnimeService.obtenerDetalle.mockResolvedValueOnce({
      anime: {
        id: 'ext-1',
        externalId: 'ext-1',
        titulo: 'Bleach',
        sinopsis: '12345!?', // sin letras alfanum normales en inglés
        calificacionPromedio: 7.5,
      },
      personajes: [],
      generos: ['Acción'],
    })

    const result = await useCase.execute('ext-1')
    expect(result.anime.sinopsis).toBe('Sinopsis en español perfectamente válida')
    expect(mockAnimeRepo.upsert).not.toHaveBeenCalled()
  })
})
