import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AceptarTerminos } from '../application/usecases/usuario/AceptarTerminos'
import { IUsuarioCrudRepository } from '../domain/repositories/IUsuarioRepository'
import { DomainError } from '../domain/errors/DomainError'
import { CURRENT_TERMS_VERSION } from '../config/legal'
import { mockEntity } from './testHelpers'
import { Usuario } from '../domain/entities/Usuario'

// ── helpers ──────────────────────────────────────────────────────────────────

function buildRepo(overrides: Partial<IUsuarioCrudRepository> = {}): IUsuarioCrudRepository {
  return {
    findById: vi.fn(),
    findByUsername: vi.fn(),
    findByStripeCustomerId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    aceptarTerminos: vi.fn(),
    ...overrides,
  } as unknown as IUsuarioCrudRepository
}

function buildUsuario(partial: Partial<Usuario> = {}): Usuario {
  return mockEntity<Usuario>({
    id: 'user-1',
    email: 'test@nakama.dev',
    username: 'testuser',
    nombreDisplay: 'Test',
    perfilPrivado: false,
    resenasPublicas: true,
    listasPublicas: true,
    creadoEn: new Date('2024-01-01'),
    actualizadoEn: new Date('2024-01-01'),
    role: 'USER',
    esPremium: false,
    terminosVersion: CURRENT_TERMS_VERSION,
    terminosAceptadosEn: new Date(),
    edadConfirmada: true,
    ...partial,
  })
}

// ── suite ─────────────────────────────────────────────────────────────────────

describe('AceptarTerminos use case', () => {
  let repo: IUsuarioCrudRepository
  let useCase: AceptarTerminos

  beforeEach(() => {
    repo = buildRepo()
    useCase = new AceptarTerminos(repo)
  })

  it('lanza DomainError 400 cuando edadConfirmada es false', async () => {
    await expect(useCase.execute({ userId: 'user-1', edadConfirmada: false })).rejects.toThrow(
      DomainError
    )

    const err = await useCase
      .execute({ userId: 'user-1', edadConfirmada: false })
      .catch((e: DomainError) => e)

    expect((err as DomainError).statusCode).toBe(400)
    expect(repo.aceptarTerminos).not.toHaveBeenCalled()
  })

  it('lanza DomainError 401 cuando userId está vacío', async () => {
    await expect(useCase.execute({ userId: '', edadConfirmada: true })).rejects.toMatchObject({
      statusCode: 401,
    })

    expect(repo.aceptarTerminos).not.toHaveBeenCalled()
  })

  it('siempre persiste CURRENT_TERMS_VERSION ignorando cualquier versión pasada', async () => {
    const usuario = buildUsuario()
    vi.mocked(repo.aceptarTerminos).mockResolvedValue(usuario)

    await useCase.execute({ userId: 'user-1', edadConfirmada: true })

    expect(repo.aceptarTerminos).toHaveBeenCalledWith(
      'user-1',
      CURRENT_TERMS_VERSION,
      expect.any(Date)
    )
  })

  it('la fecha que se persiste la genera el servidor (no viene del cliente)', async () => {
    const usuario = buildUsuario()
    vi.mocked(repo.aceptarTerminos).mockResolvedValue(usuario)

    const before = new Date()
    await useCase.execute({ userId: 'user-1', edadConfirmada: true })
    const after = new Date()

    const [[, , fecha]] = vi.mocked(repo.aceptarTerminos).mock.calls
    expect(fecha.getTime()).toBeGreaterThanOrEqual(before.getTime())
    expect(fecha.getTime()).toBeLessThanOrEqual(after.getTime())
  })

  it('devuelve el usuario actualizado que retorna el repositorio', async () => {
    const usuario = buildUsuario()
    vi.mocked(repo.aceptarTerminos).mockResolvedValue(usuario)

    const result = await useCase.execute({ userId: 'user-1', edadConfirmada: true })

    expect(result).toBe(usuario)
  })

  it('propaga errores del repositorio sin modificarlos', async () => {
    vi.mocked(repo.aceptarTerminos).mockRejectedValue(new DomainError('DB error', 500))

    await expect(useCase.execute({ userId: 'user-1', edadConfirmada: true })).rejects.toMatchObject(
      { statusCode: 500 }
    )
  })
})
