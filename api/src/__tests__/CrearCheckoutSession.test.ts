import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CrearCheckoutSession } from '../application/usecases/pagos/CrearCheckoutSession'
import { DomainError } from '../domain/errors/DomainError'
import { IUsuarioCrudRepository } from '../domain/repositories/IUsuarioRepository'
import { IStripeService } from '../domain/services/IStripeService'
import { createMock } from './testHelpers'

describe('CrearCheckoutSession', () => {
  let usuarioRepoMock: { findById: ReturnType<typeof vi.fn> }
  let stripeServiceMock: { crearCheckoutSession: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    vi.clearAllMocks()
    usuarioRepoMock = {
      findById: vi.fn(),
    }
    stripeServiceMock = {
      crearCheckoutSession: vi.fn(),
    }
  })

  it('lanza 404 si el usuario no existe o no tiene email', async () => {
    const useCase = new CrearCheckoutSession(
      createMock<IUsuarioCrudRepository>(usuarioRepoMock),
      createMock<IStripeService>(stripeServiceMock)
    )
    usuarioRepoMock.findById.mockResolvedValueOnce(null)

    await expect(useCase.execute('u1')).rejects.toThrow(DomainError)
  })

  it('lanza 500 si stripeService falla al generar url', async () => {
    const useCase = new CrearCheckoutSession(
      createMock<IUsuarioCrudRepository>(usuarioRepoMock),
      createMock<IStripeService>(stripeServiceMock)
    )
    usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'u1', email: 'test@nakama.com' })
    stripeServiceMock.crearCheckoutSession.mockResolvedValueOnce(null)

    await expect(useCase.execute('u1')).rejects.toThrow(DomainError)
  })

  it('retorna url de checkout si todo es exitoso', async () => {
    const useCase = new CrearCheckoutSession(
      createMock<IUsuarioCrudRepository>(usuarioRepoMock),
      createMock<IStripeService>(stripeServiceMock)
    )
    usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'u1', email: 'test@nakama.com' })
    stripeServiceMock.crearCheckoutSession.mockResolvedValueOnce(
      'https://checkout.stripe.com/pay/123'
    )

    const res = await useCase.execute('u1')
    expect(res).toBe('https://checkout.stripe.com/pay/123')
  })
})
