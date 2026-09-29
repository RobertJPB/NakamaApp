import { describe, it, expect, vi } from 'vitest'
import { CrearResena } from '../application/usecases/resena/CrearResena'
import { IResenaRepository } from '../domain/repositories/IResenaRepository'
import { IFeedCache } from '../domain/cache/IFeedCache'

import { ICache } from '../domain/cache/ICache'

const makeRepo = (overrides: Partial<IResenaRepository> = {}): IResenaRepository => ({
  findById: vi.fn().mockResolvedValue(null),
  findByUsuarioYAnime: vi.fn().mockResolvedValue(null),
  findByAnime: vi.fn().mockResolvedValue([]),
  findByUsuario: vi.fn().mockResolvedValue([]),
  upsert: vi.fn().mockResolvedValue({ id: 'r1', calificacion: 8 }),
  delete: vi.fn().mockResolvedValue(undefined),
  toggleLike: vi.fn().mockResolvedValue({ accion: 'liked' }),
  findFeedByUsuario: vi.fn().mockResolvedValue([]),
  findRecientes: vi.fn().mockResolvedValue([]),
  buscar: vi.fn().mockResolvedValue([]),
  findByAnimePaginado: vi
    .fn()
    .mockResolvedValue({ animeId: 'a1', page: 1, limit: 20, resenas: [] }),
  findByUsuarioPublicas: vi.fn().mockResolvedValue({ usuarioId: 'u1', resenas: [] }),
  ...overrides,
})

const makeFeedCache = (): IFeedCache => ({
  get: vi.fn().mockResolvedValue(null),
  set: vi.fn().mockResolvedValue(undefined),
  invalidate: vi.fn().mockResolvedValue(undefined),
})

const makeAnimeCache = (): ICache<string, any> => ({
  get: vi.fn().mockReturnValue(undefined),
  set: vi.fn(),
  delete: vi.fn(),
})

describe('CrearResena', () => {
  const baseInput = {
    usuarioId: 'u1',
    animeId: 'a1',
    calificacion: 8,
    contenido: 'Muy bueno',
    contieneSpoiler: false,
    esPublica: true,
  }

  it('lanza DomainError si la calificación es menor a 1', async () => {
    const repo = makeRepo()
    const uc = new CrearResena(repo, makeFeedCache(), makeAnimeCache())
    await expect(uc.execute({ ...baseInput, calificacion: 0 })).rejects.toThrow()
  })

  it('lanza DomainError si la calificación es mayor a 10', async () => {
    const repo = makeRepo()
    const uc = new CrearResena(repo, makeFeedCache(), makeAnimeCache())
    await expect(uc.execute({ ...baseInput, calificacion: 11 })).rejects.toThrow()
  })

  it('lanza DomainError 409 si ya existe una reseña para ese anime', async () => {
    const repo = makeRepo({
      findByUsuarioYAnime: vi.fn().mockResolvedValue({ id: 'existente' }),
    })
    const uc = new CrearResena(repo, makeFeedCache(), makeAnimeCache())
    await expect(uc.execute(baseInput)).rejects.toMatchObject({ statusCode: 409 })
  })

  it('crea la reseña correctamente y llama a upsert', async () => {
    const upsert = vi.fn().mockResolvedValue({ id: 'r1', calificacion: 8 })
    const repo = makeRepo({ upsert })
    const uc = new CrearResena(repo, makeFeedCache(), makeAnimeCache())

    const result = await uc.execute(baseInput)

    expect(upsert).toHaveBeenCalledOnce()
    expect(result).toMatchObject({ id: 'r1' })
  })
})
