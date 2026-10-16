import { describe, it, expect, vi, beforeEach, Mocked } from 'vitest'
import { EliminarCuenta } from '../application/usecases/usuario/EliminarCuenta'
import { IUsuarioRepository } from '../domain/repositories/IUsuarioRepository'
import { ISuscripcionRepository } from '../domain/repositories/ISuscripcionRepository'
import { IStripeService } from '../domain/services/IStripeService'
import { IAuthService } from '../domain/services/IAuthService'
import { DomainError } from '../domain/errors/DomainError'

describe('EliminarCuenta', () => {
  let usuarioRepoMock: Mocked<IUsuarioRepository>
  let suscripcionRepoMock: Mocked<ISuscripcionRepository>
  let stripeServiceMock: Mocked<IStripeService>
  let authServiceMock: Mocked<IAuthService>
  let eliminarCuenta: EliminarCuenta

  beforeEach(() => {
    usuarioRepoMock = {
      findByIdRaw: vi.fn(),
      delete: vi.fn(),
    } as any as Mocked<IUsuarioRepository>

    suscripcionRepoMock = {
      findByUsuarioId: vi.fn(),
    } as any as Mocked<ISuscripcionRepository>

    stripeServiceMock = {
      cancelarSuscripcion: vi.fn(),
    } as any as Mocked<IStripeService>

    authServiceMock = {
      deleteUser: vi.fn(),
    } as any as Mocked<IAuthService>

    eliminarCuenta = new EliminarCuenta(
      usuarioRepoMock,
      suscripcionRepoMock,
      stripeServiceMock,
      authServiceMock
    )
  })

  it('debería lanzar error si el usuario no existe', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue(null)
    await expect(eliminarCuenta.execute('user123')).rejects.toThrow(DomainError)
    await expect(eliminarCuenta.execute('user123')).rejects.toThrow('Usuario no encontrado')
  })

  it('debería eliminar el usuario sin suscripción de Stripe', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue({ id: 'user123' } as any)
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue(null)

    await eliminarCuenta.execute('user123')

    expect(stripeServiceMock.cancelarSuscripcion).not.toHaveBeenCalled()
    expect(authServiceMock.deleteUser).toHaveBeenCalledWith('user123')
    expect(usuarioRepoMock.delete).toHaveBeenCalledWith('user123')
  })

  it('debería cancelar suscripción de Stripe y luego eliminar el usuario', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue({
      id: 'user123',
    } as any)
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue({
      externalSubscriptionId: 'sub_123',
    } as any)

    await eliminarCuenta.execute('user123')

    expect(stripeServiceMock.cancelarSuscripcion).toHaveBeenCalledWith('sub_123')
    expect(authServiceMock.deleteUser).toHaveBeenCalledWith('user123')
    expect(usuarioRepoMock.delete).toHaveBeenCalledWith('user123')
  })

  it('no borra Auth ni BD si Stripe falla al cancelar', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue({
      id: 'user123',
    } as any)
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue({
      externalSubscriptionId: 'sub_123',
    } as any)
    stripeServiceMock.cancelarSuscripcion.mockRejectedValue(new Error('stripe down'))

    await expect(eliminarCuenta.execute('user123')).rejects.toThrow('stripe down')
    expect(authServiceMock.deleteUser).not.toHaveBeenCalled()
    expect(usuarioRepoMock.delete).not.toHaveBeenCalled()
  })

  it('no borra la BD si falla Supabase Auth (el usuario podría reaparecer)', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue({ id: 'user123' } as any)
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue(null)
    authServiceMock.deleteUser.mockRejectedValue(new Error('auth down'))

    await expect(eliminarCuenta.execute('user123')).rejects.toThrow('auth down')
    expect(usuarioRepoMock.delete).not.toHaveBeenCalled()
  })

  it('lanza error reintentable si falla la BD tras borrar Auth', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue({ id: 'user123' } as any)
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue(null)
    usuarioRepoMock.delete.mockRejectedValueOnce(new Error('db down'))

    await expect(eliminarCuenta.execute('user123')).rejects.toThrow(DomainError)

    // Reintento: todos los pasos son idempotentes
    usuarioRepoMock.delete.mockResolvedValueOnce(undefined)
    await expect(eliminarCuenta.execute('user123')).resolves.toBeUndefined()
    expect(authServiceMock.deleteUser).toHaveBeenCalledTimes(2)
  })
})
