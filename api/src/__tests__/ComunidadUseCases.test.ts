import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  CrearComunidad,
  EditarComunidad,
  EliminarComunidad,
  UnirseComunidad,
  SalirComunidad,
} from '../application/usecases/comunidad/ComunidadUseCases'
import type {
  IComunidadCrudRepository,
  IComunidadMembresiaRepository,
  IComunidadSolicitudesRepository,
} from '../domain/repositories/IComunidadRepository'

// ── Minimal mock covering all required interfaces ──────────────────────────
const base = {
  findById: vi.fn(),
  findMany: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  // Membresía
  agregarMiembro: vi.fn(),
  eliminarMiembro: vi.fn(),
  esMiembro: vi.fn(),
  obtenerRolMiembro: vi.fn(),
  banearUsuario: vi.fn(),
  isBanned: vi.fn(),
  cambiarRol: vi.fn(),
  // Solicitudes
  crearSolicitud: vi.fn(),
  aceptarSolicitud: vi.fn(),
  rechazarSolicitud: vi.fn(),
  listarSolicitudes: vi.fn(),
  // Búsqueda / publicaciones / encuestas
  buscar: vi.fn(),
  listarPublicaciones: vi.fn(),
  crearPublicacion: vi.fn(),
  editarPublicacion: vi.fn(),
  eliminarPublicacion: vi.fn(),
  crearEncuesta: vi.fn(),
  votarEncuesta: vi.fn(),
  listarEncuestas: vi.fn(),
  listarMiembros: vi.fn(),
  listarComunidadesUsuario: vi.fn(),
}

beforeEach(() => vi.clearAllMocks())

// ─────────────────────────────────────────────────────────────────────────────
// CrearComunidad
// ─────────────────────────────────────────────────────────────────────────────
describe('CrearComunidad', () => {
  const repo = base as unknown as IComunidadCrudRepository

  it('lanza 400 si el nombre está vacío', async () => {
    await expect(
      new CrearComunidad(repo).execute({ nombre: '  ', tipo: 'ANIME' })
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('delega al repositorio con los datos correctos', async () => {
    vi.mocked(base.create).mockResolvedValue({ id: 'c1' } as never)
    const result = await new CrearComunidad(repo).execute({
      nombre: 'Nakama Fans',
      tipo: 'ANIME',
      creadoPor: 'user-1',
    })
    expect(base.create).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'Nakama Fans', tipo: 'ANIME', creadoPor: 'user-1' })
    )
    expect(result).toEqual({ id: 'c1' })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// EditarComunidad
// ─────────────────────────────────────────────────────────────────────────────
describe('EditarComunidad', () => {
  const repo = base as unknown as IComunidadCrudRepository & IComunidadMembresiaRepository

  it('lanza 404 si la comunidad no existe', async () => {
    vi.mocked(base.findById).mockResolvedValue(null)
    await expect(
      new EditarComunidad(repo).execute('com-1', 'user-1', { nombre: 'Nuevo' })
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('lanza 403 si el usuario no tiene permisos', async () => {
    vi.mocked(base.findById).mockResolvedValue({
      id: 'com-1',
      nombre: 'Old',
      tipo: 'ANIME',
      esPrivada: false,
      totalMiembros: 1,
      esOficial: false,
      creadoEn: new Date(),
      creadoPor: 'owner-99',
    } as never)
    vi.mocked(base.obtenerRolMiembro).mockResolvedValue(null)
    await expect(
      new EditarComunidad(repo).execute('com-1', 'user-1', { nombre: 'Hack' })
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('actualiza cuando el usuario es el creador', async () => {
    vi.mocked(base.findById).mockResolvedValue({
      id: 'com-1',
      nombre: 'Old',
      tipo: 'ANIME',
      esPrivada: false,
      totalMiembros: 1,
      esOficial: false,
      creadoEn: new Date(),
      creadoPor: 'user-1',
    } as never)
    vi.mocked(base.obtenerRolMiembro).mockResolvedValue({ rol: 'ADMIN' } as never)
    vi.mocked(base.update).mockResolvedValue({ id: 'com-1', nombre: 'Nuevo' } as never)

    const result = await new EditarComunidad(repo).execute('com-1', 'user-1', { nombre: 'Nuevo' })
    expect(base.update).toHaveBeenCalledWith('com-1', expect.objectContaining({ nombre: 'Nuevo' }))
    expect(result).toMatchObject({ nombre: 'Nuevo' })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// EliminarComunidad
// ─────────────────────────────────────────────────────────────────────────────
describe('EliminarComunidad', () => {
  const repo = base as unknown as IComunidadCrudRepository

  it('lanza 404 si la comunidad no existe', async () => {
    vi.mocked(base.findById).mockResolvedValue(null)
    await expect(
      new EliminarComunidad(repo).execute('com-1', 'user-1')
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('lanza 403 si el usuario no es el creador', async () => {
    vi.mocked(base.findById).mockResolvedValue({
      id: 'com-1',
      creadoPor: 'owner-99',
      nombre: 'Test',
      tipo: 'ANIME',
      esPrivada: false,
      totalMiembros: 1,
      esOficial: false,
      creadoEn: new Date(),
    } as never)
    await expect(
      new EliminarComunidad(repo).execute('com-1', 'user-1')
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('elimina correctamente cuando el usuario es el creador', async () => {
    vi.mocked(base.findById).mockResolvedValue({
      id: 'com-1',
      creadoPor: 'user-1',
      nombre: 'Test',
      tipo: 'ANIME',
      esPrivada: false,
      totalMiembros: 1,
      esOficial: false,
      creadoEn: new Date(),
    } as never)
    vi.mocked(base.delete).mockResolvedValue(undefined as never)
    await new EliminarComunidad(repo).execute('com-1', 'user-1')
    expect(base.delete).toHaveBeenCalledWith('com-1')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// UnirseComunidad
// ─────────────────────────────────────────────────────────────────────────────
describe('UnirseComunidad', () => {
  const repo = base as unknown as IComunidadCrudRepository &
    IComunidadMembresiaRepository &
    IComunidadSolicitudesRepository

  it('lanza 403 si el usuario está baneado', async () => {
    vi.mocked(base.isBanned).mockResolvedValue(true as never)
    await expect(
      new UnirseComunidad(repo).execute('user-1', 'com-1')
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('retorna estado "unido" si ya es miembro', async () => {
    vi.mocked(base.isBanned).mockResolvedValue(false as never)
    vi.mocked(base.esMiembro).mockResolvedValue(true as never)
    const result = await new UnirseComunidad(repo).execute('user-1', 'com-1')
    expect(result).toEqual({ estado: 'unido' })
  })

  it('retorna estado "pendiente" en comunidad privada sin invitación', async () => {
    vi.mocked(base.isBanned).mockResolvedValue(false as never)
    vi.mocked(base.esMiembro).mockResolvedValue(false as never)
    vi.mocked(base.findById).mockResolvedValue({
      id: 'com-1',
      esPrivada: true,
      tipo: 'ANIME',
      nombre: 'Privada',
      totalMiembros: 0,
      esOficial: false,
      creadoEn: new Date(),
      creadoPor: 'owner',
    } as never)
    vi.mocked(base.crearSolicitud).mockResolvedValue(undefined as never)

    const result = await new UnirseComunidad(repo).execute('user-1', 'com-1', false)
    expect(result).toEqual({ estado: 'pendiente' })
    expect(base.crearSolicitud).toHaveBeenCalledWith('user-1', 'com-1')
  })

  it('retorna estado "unido" en comunidad pública', async () => {
    vi.mocked(base.isBanned).mockResolvedValue(false as never)
    vi.mocked(base.esMiembro).mockResolvedValue(false as never)
    vi.mocked(base.findById).mockResolvedValue({
      id: 'com-1',
      esPrivada: false,
      tipo: 'ANIME',
      nombre: 'Publica',
      totalMiembros: 0,
      esOficial: false,
      creadoEn: new Date(),
      creadoPor: 'owner',
    } as never)
    vi.mocked(base.agregarMiembro).mockResolvedValue(undefined as never)

    const result = await new UnirseComunidad(repo).execute('user-1', 'com-1')
    expect(result).toEqual({ estado: 'unido' })
    expect(base.agregarMiembro).toHaveBeenCalledWith('user-1', 'com-1')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// SalirComunidad
// ─────────────────────────────────────────────────────────────────────────────
describe('SalirComunidad', () => {
  const repo = base as unknown as IComunidadCrudRepository & IComunidadMembresiaRepository

  it('lanza 400 si el creador intenta salir', async () => {
    vi.mocked(base.findById).mockResolvedValue({
      id: 'com-1',
      creadoPor: 'user-1',
      nombre: 'Test',
      tipo: 'ANIME',
      esPrivada: false,
      totalMiembros: 1,
      esOficial: false,
      creadoEn: new Date(),
    } as never)
    await expect(
      new SalirComunidad(repo).execute('user-1', 'com-1')
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('sale correctamente si el usuario es miembro no-creador', async () => {
    vi.mocked(base.findById).mockResolvedValue({
      id: 'com-1',
      creadoPor: 'owner',
      nombre: 'Test',
      tipo: 'ANIME',
      esPrivada: false,
      totalMiembros: 5,
      esOficial: false,
      creadoEn: new Date(),
    } as never)
    vi.mocked(base.esMiembro).mockResolvedValue(true as never)
    vi.mocked(base.eliminarMiembro).mockResolvedValue(undefined as never)

    await new SalirComunidad(repo).execute('user-1', 'com-1')
    expect(base.eliminarMiembro).toHaveBeenCalledWith('user-1', 'com-1')
  })
})
