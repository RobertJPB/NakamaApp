import { describe, it, expect, vi } from 'vitest'
import { ObtenerFeed } from '../application/usecases/feed/ObtenerFeed'
import { IUsuarioRepository } from '../domain/repositories/IUsuarioRepository'
import { IResenaRepository } from '../domain/repositories/IResenaRepository'
import { IFeedCache } from '../domain/cache/IFeedCache'

const FEED_MOCK = [{ id: 'f1', tipo: 'resena' }]

const makeUsuarioRepo = (overrides: Partial<IUsuarioRepository> = {}): IUsuarioRepository => ({
  findById: vi.fn().mockResolvedValue({ id: 'u1', username: 'test' }),
  findByUsername: vi.fn().mockResolvedValue(null),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  getSeguidores: vi.fn().mockResolvedValue([]),
  getSiguiendo: vi.fn().mockResolvedValue([]),
  toggleSeguir: vi.fn().mockResolvedValue({ accion: 'seguido' }),
  findByIdRaw: vi.fn().mockResolvedValue(null),
  findPerfilPorUsername: vi.fn().mockResolvedValue(null),
  obtenerEstadoSeguimiento: vi.fn().mockResolvedValue(undefined),
  findSeguidores: vi.fn().mockResolvedValue([]),
  findSiguiendo: vi.fn().mockResolvedValue([]),
  buscarUsuarios: vi.fn().mockResolvedValue([]),
  findSeguidoIds: vi.fn().mockResolvedValue([]),
  findSugeridos: vi.fn().mockResolvedValue([]),
  findActividad: vi.fn().mockResolvedValue({ publicaciones: [], resenas: [] }),
  findByStripeCustomerId: vi.fn().mockResolvedValue(null),
  upsertDispositivo: vi.fn().mockResolvedValue({}),
  bloquearUsuario: vi.fn().mockResolvedValue(undefined),
  desbloquearUsuario: vi.fn().mockResolvedValue(undefined),
  getBloqueados: vi.fn().mockResolvedValue([]),
  listarBloqueados: vi.fn().mockResolvedValue([]),
  aceptarTerminos: vi.fn().mockResolvedValue({}),
  exportarDatos: vi.fn().mockResolvedValue({
    resenas: [],
    biblioteca: [],
    colecciones: [],
    publicaciones: [],
    comentarios: [],
    seguidores: [],
    siguiendo: [],
    comunidades: [],
    tierLists: [],
    logros: [],
    notificaciones: [],
  }),
  ...overrides,
})

const makeResenaRepo = (overrides: Partial<IResenaRepository> = {}): IResenaRepository => ({
  findById: vi.fn().mockResolvedValue(null),
  findByUsuarioYAnime: vi.fn().mockResolvedValue(null),
  findByAnime: vi.fn().mockResolvedValue([]),
  findByUsuario: vi.fn().mockResolvedValue([]),
  create: vi.fn().mockResolvedValue({}),
  upsert: vi.fn().mockResolvedValue({}),
  delete: vi.fn().mockResolvedValue(undefined),
  toggleLike: vi.fn().mockResolvedValue({ accion: 'liked' }),
  findFeedByUsuario: vi.fn().mockResolvedValue(FEED_MOCK),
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

describe('ObtenerFeed (sin caché)', () => {
  it('lanza DomainError 404 si el usuario no existe', async () => {
    const usuarioRepo = makeUsuarioRepo({ findById: vi.fn().mockResolvedValue(null) })
    const resenaRepo = makeResenaRepo()
    const uc = new ObtenerFeed(usuarioRepo, resenaRepo, makeFeedCache())
    await expect(uc.execute({ usuarioId: 'noexiste' })).rejects.toMatchObject({ statusCode: 404 })
  })

  it('llama a findFeedByUsuario y devuelve el resultado', async () => {
    const findFeedByUsuario = vi.fn().mockResolvedValue(FEED_MOCK)
    const usuarioRepo = makeUsuarioRepo()
    const resenaRepo = makeResenaRepo({ findFeedByUsuario })
    const uc = new ObtenerFeed(usuarioRepo, resenaRepo, makeFeedCache())

    const result = await uc.execute({ usuarioId: 'u1' })

    expect(findFeedByUsuario).toHaveBeenCalledOnce()
    expect(result).toEqual(FEED_MOCK)
  })

  it('pasa cursor y limit al repositorio', async () => {
    const findFeedByUsuario = vi.fn().mockResolvedValue([])
    const usuarioRepo = makeUsuarioRepo()
    const resenaRepo = makeResenaRepo({ findFeedByUsuario })
    const uc = new ObtenerFeed(usuarioRepo, resenaRepo, makeFeedCache())

    await uc.execute({ usuarioId: 'u1', cursor: '2024-01-01T00:00:00.000Z', limit: 10 })

    expect(findFeedByUsuario).toHaveBeenCalledWith('u1', '2024-01-01T00:00:00.000Z', 10, [])
  })
})
