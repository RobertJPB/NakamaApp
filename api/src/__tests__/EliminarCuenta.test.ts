import { describe, it, expect, vi, beforeEach } from 'vitest'
import { EliminarCuenta } from '../application/usecases/usuario/EliminarCuenta'
import { IUsuarioRepository } from '../domain/repositories/IUsuarioRepository'
import { IStripeService } from '../domain/services/IStripeService'
import { IAuthService } from '../domain/services/IAuthService'
import { DomainError } from '../domain/errors/DomainError'

describe('EliminarCuenta', () => {
  let usuarioRepoMock: vi.Mocked<IUsuarioRepository>
  let stripeServiceMock: vi.Mocked<IStripeService>
  let authServiceMock: vi.Mocked<IAuthService>
  let eliminarCuenta: EliminarCuenta

  beforeEach(() => {
    usuarioRepoMock = {
      findByIdRaw: vi.fn(),
      delete: vi.fn(),
    } as unknown as vi.Mocked<IUsuarioRepository>

    stripeServiceMock = {
      cancelarSuscripcion: vi.fn(),
    } as unknown as vi.Mocked<IStripeService>

    authServiceMock = {
      deleteUser: vi.fn(),
    } as unknown as vi.Mocked<IAuthService>

    eliminarCuenta = new EliminarCuenta(usuarioRepoMock, stripeServiceMock, authServiceMock)
  })

  it('debería lanzar error si el usuario no existe', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue(null)
    await expect(eliminarCuenta.execute('user123')).rejects.toThrow(DomainError)
    await expect(eliminarCuenta.execute('user123')).rejects.toThrow('Usuario no encontrado')
  })

  it('debería eliminar el usuario sin suscripción de Stripe', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue({ id: 'user123' } as any)
    
    await eliminarCuenta.execute('user123')
    
    expect(stripeServiceMock.cancelarSuscripcion).not.toHaveBeenCalled()
    expect(authServiceMock.deleteUser).toHaveBeenCalledWith('user123')
    expect(usuarioRepoMock.delete).toHaveBeenCalledWith('user123')
  })

  it('debería cancelar suscripción de Stripe y luego eliminar el usuario', async () => {
    usuarioRepoMock.findByIdRaw.mockResolvedValue({ 
      id: 'user123', 
      stripeSubscriptionId: 'sub_123' 
    } as any)
    
    await eliminarCuenta.execute('user123')
    
    expect(stripeServiceMock.cancelarSuscripcion).toHaveBeenCalledWith('sub_123')
    expect(authServiceMock.deleteUser).toHaveBeenCalledWith('user123')
    expect(usuarioRepoMock.delete).toHaveBeenCalledWith('user123')
  })
})
