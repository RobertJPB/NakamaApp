import { describe, it, expect, vi } from 'vitest'
import { EditarResena } from '../application/usecases/resena/EditarResena'
import { IResenaRepository } from '../domain/repositories/IResenaRepository'
import { createMock } from './testHelpers'
import type { IAnimeRepository } from '../domain/repositories/IAnimeRepository'
import type { ICache } from '../domain/cache/ICache'

const RESENA_MOCK = {
  id: 'r1',
  usuarioId: 'u1',
  animeId: 'a1',
  calificacion: 7,
  contenido: 'Buena serie',
  contieneSpoiler: false,
  esPublica: true,
  etiquetas: [],
  editadoEn: null,
}

const makeRepo = (overrides: Partial<IResenaRepository> = {}): IResenaRepository => ({
  findById: vi.fn().mockResolvedValue(RESENA_MOCK),
  findByUsuarioYAnime: vi.fn().mockResolvedValue(null),
  findByAnime: vi.fn().mockResolvedValue([]),
  findByUsuario: vi.fn().mockResolvedValue([]),
  create: vi.fn().mockResolvedValue(RESENA_MOCK),
  upsert: vi.fn().mockResolvedValue({ ...RESENA_MOCK, editadoEn: new Date() }),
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

describe('EditarResena', () => {
  it('lanza 404 si la reseña no existe', async () => {
    const repo = makeRepo({ findById: vi.fn().mockResolvedValue(null) })
    const uc = new EditarResena(repo)
    await expect(
      uc.execute({ resenaId: 'no-existe', usuarioId: 'u1', calificacion: 8 })
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('lanza 403 si el usuario no es el autor', async () => {
    const repo = makeRepo()
    const uc = new EditarResena(repo)
    await expect(
      uc.execute({ resenaId: 'r1', usuarioId: 'otro-usuario', calificacion: 8 })
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('lanza error si la nueva calificación es inválida (0)', async () => {
    const repo = makeRepo()
    const uc = new EditarResena(repo)
    await expect(uc.execute({ resenaId: 'r1', usuarioId: 'u1', calificacion: 0 })).rejects.toThrow()
  })

  it('lanza error si la nueva calificación es inválida (11)', async () => {
    const repo = makeRepo()
    const uc = new EditarResena(repo)
    await expect(
      uc.execute({ resenaId: 'r1', usuarioId: 'u1', calificacion: 11 })
    ).rejects.toThrow()
  })

  it('actualiza correctamente solo los campos proporcionados', async () => {
    const upsert = vi
      .fn()
      .mockResolvedValue({ ...RESENA_MOCK, calificacion: 9, contenido: 'Genial' })
    const repo = makeRepo({ upsert })
    const uc = new EditarResena(repo)

    await uc.execute({
      resenaId: 'r1',
      usuarioId: 'u1',
      calificacion: 9,
      contenido: 'Genial',
    })

    expect(upsert).toHaveBeenCalledOnce()
    const llamada = upsert.mock.calls[0][0]
    expect(llamada.calificacion).toBe(9)
    expect(llamada.contenido).toBe('Genial')
    expect(llamada.editadoEn).toBeInstanceOf(Date)
  })

  it('mantiene los campos originales si no se pasan', async () => {
    const upsert = vi.fn().mockResolvedValue(RESENA_MOCK)
    const repo = makeRepo({ upsert })
    const uc = new EditarResena(repo)

    await uc.execute({ resenaId: 'r1', usuarioId: 'u1' })

    const llamada = upsert.mock.calls[0][0]
    expect(llamada.calificacion).toBe(RESENA_MOCK.calificacion) // sin cambio
    expect(llamada.contenido).toBe(RESENA_MOCK.contenido) // sin cambio
  })

  it('procesa correctamente fechas en formato string', async () => {
    const resenaConFechasString = {
      ...RESENA_MOCK,
      fechaVisto: '2025-01-01T00:00:00.000Z',
      creadoEn: '2025-01-01T00:00:00.000Z',
      editadoEn: '2025-01-02T00:00:00.000Z',
    }
    const repo = makeRepo({ findById: vi.fn().mockResolvedValue(resenaConFechasString) })
    const uc = new EditarResena(repo)

    const result = await uc.execute({ resenaId: 'r1', usuarioId: 'u1', calificacion: 10 })
    expect(result).toBeDefined()
  })

  it('invalida la caché del anime si se provee repo y caché', async () => {
    const repo = makeRepo()
    const animeRepo = {
      findById: vi.fn().mockResolvedValue({ id: 'a1', externalId: 'ext-999' }),
      buscarPorIdOExternalId: vi.fn(),
      buscarPorTitulo: vi.fn(),
      findPopulares: vi.fn(),
      findTopValorados: vi.fn(),
      upsert: vi.fn(),
      upsertBatch: vi.fn(),
      count: vi.fn(),
    }
    const animeCache = {
      get: vi.fn(),
      set: vi.fn(),
      delete: vi.fn(),
      clear: vi.fn(),
    }
    const uc = new EditarResena(
      repo,
      createMock<IAnimeRepository>(animeRepo),
      createMock<ICache<string, unknown>>(animeCache)
    )

    await uc.execute({ resenaId: 'r1', usuarioId: 'u1', calificacion: 8 })

    expect(animeRepo.findById).toHaveBeenCalledWith('a1')
    expect(animeCache.delete).toHaveBeenCalledWith('detalle_exec_ext-999')
  })
})
