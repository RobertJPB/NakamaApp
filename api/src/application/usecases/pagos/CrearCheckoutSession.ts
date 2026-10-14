import { IUsuarioCrudRepository } from '../../../domain/repositories/IUsuarioRepository'
import { IStripeService } from '../../../domain/services/IStripeService'
import { DomainError } from '../../../domain/errors/DomainError'

export class CrearCheckoutSession {
  constructor(
    private readonly usuarioRepo: IUsuarioCrudRepository,
    private readonly stripeService: IStripeService
  ) {}

  async execute(userId: string): Promise<string> {
    const usuario = await this.usuarioRepo.findById(userId)
    if (!usuario || !usuario.email) throw new DomainError('Usuario no encontrado', 404)

    const url = await this.stripeService.crearCheckoutSession(userId, usuario.email)
    if (!url) throw new DomainError('No se pudo crear la sesión de pago', 500)

    return url
  }
}
