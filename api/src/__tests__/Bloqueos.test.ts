import { describe, it, expect, vi } from 'vitest'
import {
  BloquearUsuario,
  DesbloquearUsuario,
  ListarBloqueados,
  ComprobarBloqueo,
} from '../application/usecases/usuario/Bloqueos'
import { IUsuarioRepository } from '../domain/repositories/IUsuarioRepository'
import { createMock } from './testHelpers'

const makeRepo = (overrides: Partial<IUsuarioRepository> = {}): IUsuarioRepository =>
  createMock<IUsuarioRepository>({
    findById: vi.fn().mockResolvedValue({ id: 'u2' }),
    bloquearUsuario: vi.fn().mockResolvedValue(undefined),
    desbloquearUsuario: vi.fn().mockResolvedValue(undefined),
    getBloqueados: vi.fn().mockResolvedValue([]),
    listarBloqueados: vi.fn().mockResolvedValue([]),
    ...overrides,
  })

describe('BloquearUsuario', () => {
  it('rechaza bloquearse a uno mismo con 400', async () => {
    const bloquear = vi.fn()
    const uc = new BloquearUsuario(makeRepo({ bloquearUsuario: bloquear }))
    await expect(uc.execute('u1', 'u1')).rejects.toMatchObject({ statusCode: 400 })
    expect(bloquear).not.toHaveBeenCalled()
  })

  it('devuelve 404 si el usuario no existe', async () => {
    const uc = new BloquearUsuario(makeRepo({ findById: vi.fn().mockResolvedValue(null) }))
    await expect(uc.execute('u1', 'u2')).rejects.toMatchObject({ statusCode: 404 })
  })

  it('bloquea cuando todo es válido', async () => {
    const bloquear = vi.fn().mockResolvedValue(undefined)
    const uc = new BloquearUsuario(makeRepo({ bloquearUsuario: bloquear }))
    await uc.execute('u1', 'u2')
    expect(bloquear).toHaveBeenCalledWith('u1', 'u2')
  })
})

describe('DesbloquearUsuario', () => {
  it('delega en el repositorio', async () => {
    const desbloquear = vi.fn().mockResolvedValue(undefined)
    await new DesbloquearUsuario(makeRepo({ desbloquearUsuario: desbloquear })).execute('u1', 'u2')
    expect(desbloquear).toHaveBeenCalledWith('u1', 'u2')
  })
})

describe('ListarBloqueados', () => {
  it('devuelve la lista del repositorio', async () => {
    const lista = [{ id: 'u2', username: 'x', nombreDisplay: 'X' }]
    const uc = new ListarBloqueados(
      makeRepo({ listarBloqueados: vi.fn().mockResolvedValue(lista) })
    )
    await expect(uc.execute('u1')).resolves.toEqual(lista)
  })
})

describe('ComprobarBloqueo', () => {
  it('true si hay bloqueo en cualquier dirección', async () => {
    const uc = new ComprobarBloqueo(makeRepo({ getBloqueados: vi.fn().mockResolvedValue(['u2']) }))
    await expect(uc.execute('u1', 'u2')).resolves.toBe(true)
  })

  it('false para el mismo usuario o sin bloqueo', async () => {
    const uc = new ComprobarBloqueo(makeRepo())
    await expect(uc.execute('u1', 'u1')).resolves.toBe(false)
    await expect(uc.execute('u1', 'u2')).resolves.toBe(false)
  })
})
