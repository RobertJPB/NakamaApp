import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'
import { IStripeService } from '../../../domain/services/IStripeService'
import { IAuthService } from '../../../domain/services/IAuthService'

export class EliminarCuenta {
  constructor(
    private readonly usuarioRepo: IUsuarioRepository,
    private readonly stripeService: IStripeService,
    private readonly authService: IAuthService
  ) {}

  async execute(usuarioId: string): Promise<void> {
    const usuario = await this.usuarioRepo.findByIdRaw(usuarioId)
    if (!usuario) {
      throw new DomainError('Usuario no encontrado', 404)
    }

    // 1. Cancelar suscripción de Stripe si existe
    if (usuario.stripeSubscriptionId) {
      await this.stripeService.cancelarSuscripcion(usuario.stripeSubscriptionId)
    }

    // 2. Eliminar de Supabase Auth
    await this.authService.deleteUser(usuarioId)

    // 3. Eliminar de la base de datos (con onDelete: Cascade esto borra relaciones)
    await this.usuarioRepo.delete(usuarioId)
  }
}
