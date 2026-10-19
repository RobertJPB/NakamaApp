import { describe, it, expect, vi, beforeEach } from 'vitest'
import { RegistrarUsuario } from '../application/usecases/usuario/RegistrarUsuario'
import { ObtenerEstadisticasUsuario } from '../application/usecases/usuario/ObtenerEstadisticasUsuario'
import { Username } from '../domain/value-objects/Username'
import { DomainError } from '../domain/errors/DomainError'
import { createMock } from './testHelpers'
import type { IUsuarioRepository } from '../domain/repositories/IUsuarioRepository'
import type { IEstadisticasRepository } from '../domain/repositories/IEstadisticasRepository'

describe('Username Value Object', () => {
  it('permite usernames válidos de 3 a 50 caracteres alfanuméricos y guiones bajos', () => {
    const u = new Username('Monkey_D_Luffy')
    expect(u.value).toBe('monkey_d_luffy')
  })

  it('lanza DomainError 400 si el username es muy corto o tiene caracteres prohibidos', () => {
    expect(() => new Username('ab')).toThrow(DomainError)
    expect(() => new Username('invalid user!')).toThrow(DomainError)
  })
})

describe('RegistrarUsuario UseCase', () => {
  let mockUsuarioRepo: {
    findByUsername: ReturnType<typeof vi.fn>
    create: ReturnType<typeof vi.fn>
  }
  let useCase: RegistrarUsuario

  beforeEach(() => {
    mockUsuarioRepo = {
      findByUsername: vi.fn(),
      create: vi.fn(),
    }
    useCase = new RegistrarUsuario(createMock<IUsuarioRepository>(mockUsuarioRepo))
  })

  it('registra un usuario nuevo con éxito', async () => {
    mockUsuarioRepo.findByUsername.mockResolvedValueOnce(null)
    mockUsuarioRepo.create.mockResolvedValueOnce({
      id: 'u1',
      email: 'zoro@nakama.com',
      username: 'zoro_swordsman',
      nombreDisplay: 'Roronoa Zoro',
    })

    const result = await useCase.execute({
      id: 'u1',
      email: 'zoro@nakama.com',
      username: 'zoro_swordsman',
      nombre: 'Roronoa Zoro',
    })

    expect(result.username).toBe('zoro_swordsman')
    expect(mockUsuarioRepo.create).toHaveBeenCalledWith({
      id: 'u1',
      email: 'zoro@nakama.com',
      username: 'zoro_swordsman',
      nombreDisplay: 'Roronoa Zoro',
    })
  })

  it('lanza DomainError 409 si el username ya está en uso', async () => {
    mockUsuarioRepo.findByUsername.mockResolvedValueOnce({ id: 'existing' })

    await expect(
      useCase.execute({
        id: 'u2',
        email: 'other@nakama.com',
        username: 'zoro_swordsman',
        nombre: 'Zoro Fake',
      })
    ).rejects.toMatchObject({ statusCode: 409 })
  })
})

describe('ObtenerEstadisticasUsuario UseCase', () => {
  let mockEstadisticasRepo: {
    obtenerPorUsuarioYAnio: ReturnType<typeof vi.fn>
  }
  let mockUsuarioRepo: {
    findByUsername: ReturnType<typeof vi.fn>
  }
  let useCase: ObtenerEstadisticasUsuario

  beforeEach(() => {
    mockEstadisticasRepo = {
      obtenerPorUsuarioYAnio: vi.fn(),
    }
    mockUsuarioRepo = {
      findByUsername: vi.fn(),
    }
    useCase = new ObtenerEstadisticasUsuario(
      createMock<IEstadisticasRepository>(mockEstadisticasRepo),
      createMock<IUsuarioRepository>(mockUsuarioRepo)
    )
  })

  it('lanza DomainError 404 si el usuario no existe', async () => {
    mockUsuarioRepo.findByUsername.mockResolvedValueOnce(null)
    await expect(useCase.ejecutar('inexistente')).rejects.toMatchObject({ statusCode: 404 })
  })

  it('retorna estadísticas del usuario por año/periodo', async () => {
    mockUsuarioRepo.findByUsername.mockResolvedValueOnce({ id: 'u1', username: 'sanji' })
    mockEstadisticasRepo.obtenerPorUsuarioYAnio.mockResolvedValueOnce({
      animesVistos: 25,
      totalEnLista: 30,
      generosTop: [],
      notaMedia: 8.5,
      mejoresPuntuados: [],
      peoresPuntuados: [],
    })

    const stats = await useCase.ejecutar('sanji', '2026')
    expect(stats.animesVistos).toBe(25)
    expect(mockEstadisticasRepo.obtenerPorUsuarioYAnio).toHaveBeenCalledWith('u1', '2026')
  })
})
