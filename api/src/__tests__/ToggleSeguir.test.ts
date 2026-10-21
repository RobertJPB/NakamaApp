import { describe, it, expect, vi } from 'vitest'
import { ToggleSeguir } from '../application/usecases/usuario/ToggleSeguir'
import { IUsuarioRepository } from '../domain/repositories/IUsuarioRepository'
import { IEventBus } from '../domain/events/IEventBus'

const makeRepo = (overrides: Partial<IUsuarioRepository> = {}): IUsuarioRepository => ({
  findById: vi.fn().mockResolvedValue({ id: 'u2', username: 'other' }),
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

const makeEventBus = (): IEventBus => ({
  publish: vi.fn().mockResolvedValue(undefined),
  subscribe: vi.fn(),
})

describe('ToggleSeguir', () => {
  it('lanza DomainError 400 si el usuario intenta seguirse a sí mismo', async () => {
    const repo = makeRepo()
    const uc = new ToggleSeguir(repo, makeEventBus())
    await expect(uc.execute({ seguidorId: 'u1', seguidoId: 'u1' })).rejects.toMatchObject({
      statusCode: 400,
    })
  })

  it('lanza DomainError 404 si el usuario destino no existe', async () => {
    const repo = makeRepo({
      findById: vi.fn().mockResolvedValue(null),
    })
    const uc = new ToggleSeguir(repo, makeEventBus())
    await expect(uc.execute({ seguidorId: 'u1', seguidoId: 'u2' })).rejects.toMatchObject({
      statusCode: 404,
    })
  })

  it('lanza 403 si el usuario está bloqueado (en cualquier dirección)', async () => {
    const toggleSeguir = vi.fn()
    const repo = makeRepo({
      getBloqueados: vi.fn().mockResolvedValue(['u2']),
      toggleSeguir,
    })
    const uc = new ToggleSeguir(repo, makeEventBus())
    await expect(uc.execute({ seguidorId: 'u1', seguidoId: 'u2' })).rejects.toMatchObject({
      statusCode: 403,
    })
    expect(toggleSeguir).not.toHaveBeenCalled()
  })

  it('delega a usuarioRepo.toggleSeguir y publica usuario.seguido cuando se sigue', async () => {
    const toggleSeguir = vi.fn().mockResolvedValue({ accion: 'seguido' })
    const repo = makeRepo({ toggleSeguir })
    const eventBus = makeEventBus()
    const uc = new ToggleSeguir(repo, eventBus)

    const result = await uc.execute({ seguidorId: 'u1', seguidoId: 'u2' })

    expect(toggleSeguir).toHaveBeenCalledWith('u1', 'u2')
    expect(result).toMatchObject({ accion: 'seguido' })
    expect(eventBus.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: 'usuario.seguido',
        seguidoId: 'u2',
        seguidorId: 'u1',
      })
    )
  })

  it('devuelve "dejado" y no publica si el usuario ya seguía al destino', async () => {
    const toggleSeguir = vi.fn().mockResolvedValue({ accion: 'dejado' })
    const repo = makeRepo({ toggleSeguir })
    const eventBus = makeEventBus()
    const uc = new ToggleSeguir(repo, eventBus)

    const result = await uc.execute({ seguidorId: 'u1', seguidoId: 'u2' })
    expect(result).toMatchObject({ accion: 'dejado' })
    expect(eventBus.publish).not.toHaveBeenCalled()
  })
})
