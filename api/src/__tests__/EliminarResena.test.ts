import { describe, it, expect, vi } from 'vitest'
import { EliminarResena } from '../application/usecases/resena/EliminarResena'
import { IResenaRepository } from '../domain/repositories/IResenaRepository'

const RESENA_MOCK = {
  id: 'r1',
  usuarioId: 'u1',
  animeId: 'a1',
  calificacion: 7,
}

const makeRepo = (overrides: Partial<IResenaRepository> = {}): IResenaRepository => ({
  findById: vi.fn().mockResolvedValue(RESENA_MOCK),
  findByUsuarioYAnime: vi.fn().mockResolvedValue(null),
  findByAnime: vi.fn().mockResolvedValue([]),
  findByUsuario: vi.fn().mockResolvedValue([]),
  create: vi.fn().mockResolvedValue({}),
  upsert: vi.fn().mockResolvedValue({}),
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

describe('EliminarResena', () => {
  it('lanza 404 si la reseña no existe', async () => {
    const repo = makeRepo({ findById: vi.fn().mockResolvedValue(null) })
    const uc = new EliminarResena(repo)
    await expect(uc.execute({ resenaId: 'no-existe', usuarioId: 'u1' })).rejects.toMatchObject({
      statusCode: 404,
    })
  })

  it('lanza 403 si el usuario no es el autor', async () => {
    const repo = makeRepo()
    const uc = new EliminarResena(repo)
    await expect(uc.execute({ resenaId: 'r1', usuarioId: 'atacante' })).rejects.toMatchObject({
      statusCode: 403,
    })
  })

  it('llama a delete con los parámetros correctos cuando el usuario es el autor', async () => {
    const del = vi.fn().mockResolvedValue(undefined)
    const repo = makeRepo({ delete: del })
    const uc = new EliminarResena(repo)

    await uc.execute({ resenaId: 'r1', usuarioId: 'u1' })

    expect(del).toHaveBeenCalledOnce()
    expect(del).toHaveBeenCalledWith('r1', 'u1')
  })

  it('no llama a delete si la reseña no existe', async () => {
    const del = vi.fn()
    const repo = makeRepo({ findById: vi.fn().mockResolvedValue(null), delete: del })
    const uc = new EliminarResena(repo)

    await expect(uc.execute({ resenaId: 'r1', usuarioId: 'u1' })).rejects.toThrow()
    expect(del).not.toHaveBeenCalled()
  })
})
