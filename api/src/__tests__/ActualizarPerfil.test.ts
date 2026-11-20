import { describe, it, expect, vi } from 'vitest'
import { ActualizarPerfil } from '../application/usecases/usuario/ActualizarPerfil'
import { IUsuarioRepository } from '../domain/repositories/IUsuarioRepository'

const USUARIO_MOCK = {
  id: 'u1',
  username: 'user1',
  nombreDisplay: 'Usuario 1',
  esPremium: false,
}

const makeRepo = (overrides: Partial<IUsuarioRepository> = {}): IUsuarioRepository => ({
  findById: vi.fn().mockResolvedValue(USUARIO_MOCK),
  findByUsername: vi.fn().mockResolvedValue(null),
  create: vi.fn(),
  update: vi.fn().mockResolvedValue({ ...USUARIO_MOCK }),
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

describe('ActualizarPerfil', () => {
  it('lanza 404 si el usuario no existe', async () => {
    const repo = makeRepo({ findById: vi.fn().mockResolvedValue(null) })
    const uc = new ActualizarPerfil(repo)
    await expect(uc.execute({ usuarioId: 'no-existe', username: 'nuevo' })).rejects.toMatchObject({
      statusCode: 404,
    })
  })

  it('lanza 400 si el username ya está en uso por otro usuario', async () => {
    const repo = makeRepo({
      findByUsername: vi.fn().mockResolvedValue({ id: 'u2', username: 'tomado' }),
    })
    const uc = new ActualizarPerfil(repo)
    await expect(uc.execute({ usuarioId: 'u1', username: 'tomado' })).rejects.toMatchObject({
      statusCode: 400,
    })
  })

  it('no valida username si es el mismo que el actual', async () => {
    const update = vi.fn().mockResolvedValue(USUARIO_MOCK)
    // findByUsername no debería impedir si es el mismo usuario
    const repo = makeRepo({
      findByUsername: vi.fn().mockResolvedValue(USUARIO_MOCK), // mismo usuario
      update,
    })
    const uc = new ActualizarPerfil(repo)
    // username igual al actual → no debe lanzar
    await uc.execute({ usuarioId: 'u1', username: 'user1' })
    expect(update).toHaveBeenCalled()
  })

  it('lanza 403 si usuario sin Plus intenta personalizar nombre', async () => {
    const repo = makeRepo() // esPremium: false
    const uc = new ActualizarPerfil(repo)
    await expect(
      uc.execute({ usuarioId: 'u1', nameStyleConfig: { color: '#ff0000' } })
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('permite nameStyleConfig si el usuario tiene esPremium', async () => {
    const update = vi.fn().mockResolvedValue({ ...USUARIO_MOCK, esPremium: true })
    const repo = makeRepo({
      findById: vi.fn().mockResolvedValue({ ...USUARIO_MOCK, esPremium: true }),
      update,
    })
    const uc = new ActualizarPerfil(repo)
    await uc.execute({ usuarioId: 'u1', nameStyleConfig: { color: '#ff0000' } })
    expect(update).toHaveBeenCalled()
  })

  it('llama a update con campos correctos (sin usuarioId)', async () => {
    const update = vi.fn().mockResolvedValue(USUARIO_MOCK)
    const repo = makeRepo({ update })
    const uc = new ActualizarPerfil(repo)

    await uc.execute({ usuarioId: 'u1', bio: 'Hola mundo', nombreDisplay: 'Nuevo nombre' })

    expect(update).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({
        bio: 'Hola mundo',
        nombreDisplay: 'Nuevo nombre',
      })
    )
    // usuarioId no debe estar en los campos
    const [, campos] = update.mock.calls[0]
    expect(campos).not.toHaveProperty('usuarioId')
  })

  it('acepta los banners y marcos predefinidos del editor', async () => {
    const update = vi.fn().mockResolvedValue({ ...USUARIO_MOCK })
    const uc = new ActualizarPerfil(makeRepo({ update }))
    for (const bannerUrl of [
      'linear-gradient(135deg, #09203f 0%, #537895 100%)',
      '#1d3557',
      '/banners/anime2.png',
      'https://cdn.ejemplo.com/banner.png',
      'fondo:atardecer',
    ]) {
      await expect(
        uc.execute({ usuarioId: 'u1', bannerUrl, marcoUrl: '/marcos/marco3.png' })
      ).resolves.toBeDefined()
    }
    expect(update).toHaveBeenCalledTimes(5)
  })

  it('rechaza un fondo o marco que no está en el catálogo', async () => {
    const uc = new ActualizarPerfil(makeRepo())
    await expect(uc.execute({ usuarioId: 'u1', bannerUrl: 'fondo:no-existe' })).rejects.toMatchObject({
      statusCode: 400,
    })
    await expect(uc.execute({ usuarioId: 'u1', marcoPerfil: 'no-existe' })).rejects.toMatchObject({
      statusCode: 400,
    })
  })

  it('guarda el marco de perfil y deja usar los de Plus mientras dure la beta', async () => {
    const update = vi.fn().mockResolvedValue({ ...USUARIO_MOCK })
    const uc = new ActualizarPerfil(makeRepo({ update }))
    // USUARIO_MOCK no es premium: en beta los cosméticos de Plus son gratis
    await uc.execute({ usuarioId: 'u1', marcoPerfil: 'sakura', bannerUrl: 'fondo:noche' })
    expect(update).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ marcoPerfil: 'sakura', bannerUrl: 'fondo:noche' })
    )
  })

  it('rechaza un banner que no es preset ni URL https', async () => {
    const uc = new ActualizarPerfil(makeRepo())
    await expect(
      uc.execute({ usuarioId: 'u1', bannerUrl: 'url(https://evil.com/x)' })
    ).rejects.toMatchObject({ statusCode: 400 })
  })
})
