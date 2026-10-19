import { describe, it, expect, vi, beforeEach } from 'vitest'
import { EliminarCuenta } from '../application/usecases/usuario/EliminarCuenta'
import { IUsuarioRepository, UsuarioPerfilRaw } from '../domain/repositories/IUsuarioRepository'
import { ISuscripcionRepository } from '../domain/repositories/ISuscripcionRepository'
import { Suscripcion } from '../domain/entities/Suscripcion'
import { IStripeService } from '../domain/services/IStripeService'
import { IAuthService } from '../domain/services/IAuthService'
import { DomainError } from '../domain/errors/DomainError'
import { createMock, mockEntity } from './testHelpers'

describe('EliminarCuenta', () => {
  let usuarioRepoMock: {
    findByIdRaw: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
  }
  let suscripcionRepoMock: {
    findByUsuarioId: ReturnType<typeof vi.fn>
  }
  let stripeServiceMock: {
    cancelarSuscripcion: ReturnType<typeof vi.fn>
  }
  let authServiceMock: {
    deleteUser: ReturnType<typeof vi.fn>
  }
  let eliminarCuenta: EliminarCuenta

  beforeEach(() => {
    usuarioRepoMock = {
      findByIdRaw: vi.fn(),
      delete: vi.fn(),
    }

    suscripcionRepoMock = {
      findByUsuarioId: vi.fn(),
    }

    stripeServiceMock = {
      cancelarSuscripcion: vi.fn(),
    }

    authServiceMock = {
      deleteUser: vi.fn(),
    }

    eliminarCuenta = new EliminarCuenta(
      createMock<IUsuarioRepository>(usuarioRepoMock),
      createMock<ISuscripcionRepository>(suscripcionRepoMock),
      createMock<IStripeService>(stripeServiceMock),
      createMock<IAuthService>(authServiceMock)
    )
  })

  it('debería lanzar error si el usuario no existe', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue(null)
    await expect(eliminarCuenta.execute('user123')).rejects.toThrow(DomainError)
    await expect(eliminarCuenta.execute('user123')).rejects.toThrow('Usuario no encontrado')
  })

  it('debería eliminar el usuario sin suscripción de Stripe', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue(mockEntity<UsuarioPerfilRaw>({ id: 'user123' }))
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue(null)

    await eliminarCuenta.execute('user123')

    expect(stripeServiceMock.cancelarSuscripcion).not.toHaveBeenCalled()
    expect(authServiceMock.deleteUser).toHaveBeenCalledWith('user123')
    expect(usuarioRepoMock.delete).toHaveBeenCalledWith('user123')
  })

  it('debería cancelar suscripción de Stripe y luego eliminar el usuario', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue(mockEntity<UsuarioPerfilRaw>({ id: 'user123' }))
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue(
      mockEntity<Suscripcion>({ externalSubscriptionId: 'sub_123' })
    )

    await eliminarCuenta.execute('user123')

    expect(stripeServiceMock.cancelarSuscripcion).toHaveBeenCalledWith('sub_123')
    expect(authServiceMock.deleteUser).toHaveBeenCalledWith('user123')
    expect(usuarioRepoMock.delete).toHaveBeenCalledWith('user123')
  })

  it('no borra Auth ni BD si Stripe falla al cancelar', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue(mockEntity<UsuarioPerfilRaw>({ id: 'user123' }))
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue(
      mockEntity<Suscripcion>({ externalSubscriptionId: 'sub_123' })
    )
    stripeServiceMock.cancelarSuscripcion.mockRejectedValue(new Error('stripe down'))

    await expect(eliminarCuenta.execute('user123')).rejects.toThrow('stripe down')
    expect(authServiceMock.deleteUser).not.toHaveBeenCalled()
    expect(usuarioRepoMock.delete).not.toHaveBeenCalled()
  })

  it('no borra la BD si falla Supabase Auth (el usuario podría reaparecer)', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue(mockEntity<UsuarioPerfilRaw>({ id: 'user123' }))
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue(null)
    authServiceMock.deleteUser.mockRejectedValue(new Error('auth down'))

    await expect(eliminarCuenta.execute('user123')).rejects.toThrow('auth down')
    expect(usuarioRepoMock.delete).not.toHaveBeenCalled()
  })

  it('lanza error reintentable si falla la BD tras borrar Auth', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue(mockEntity<UsuarioPerfilRaw>({ id: 'user123' }))
    suscripcionRepoMock.findByUsuarioId.mockResolvedValue(null)
    usuarioRepoMock.delete.mockRejectedValueOnce(new Error('db down'))

    await expect(eliminarCuenta.execute('user123')).rejects.toThrow(DomainError)

    // Reintento: todos los pasos son idempotentes
    usuarioRepoMock.delete.mockResolvedValueOnce(undefined)
    await expect(eliminarCuenta.execute('user123')).resolves.toBeUndefined()
    expect(authServiceMock.deleteUser).toHaveBeenCalledTimes(2)
  })
})
