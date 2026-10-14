import {
  IUsuarioCrudRepository,
  IUsuarioPerfilRepository,
} from '../../../domain/repositories/IUsuarioRepository'
import { ISuscripcionRepository } from '../../../domain/repositories/ISuscripcionRepository'
import { DomainError } from '../../../domain/errors/DomainError'
import { IStripeService } from '../../../domain/services/IStripeService'
import { IAuthService } from '../../../domain/services/IAuthService'
import { ILogger, NoopLogger } from '../../ports/ILogger'

export class EliminarCuenta {
  private readonly logger: ILogger

  constructor(
    private readonly usuarioRepo: IUsuarioCrudRepository & IUsuarioPerfilRepository,
    private readonly suscripcionRepo: ISuscripcionRepository,
    private readonly stripeService: IStripeService,
    private readonly authService: IAuthService,
    logger?: ILogger
  ) {
    this.logger = logger || new NoopLogger()
  }

  async execute(usuarioId: string): Promise<void> {
    const usuario = await this.usuarioRepo.findByIdRaw(usuarioId)
    if (!usuario) {
      throw new DomainError('Usuario no encontrado', 404)
    }

    // 1. Cancelar suscripción de Stripe (lanza si falla, salvo que ya esté cancelada)
    const suscripcion = await this.suscripcionRepo.findByUsuarioId(usuarioId)
    if (suscripcion?.externalSubscriptionId) {
      await this.stripeService.cancelarSuscripcion(suscripcion.externalSubscriptionId)
    }

    // 2. Eliminar de Supabase Auth (idempotente: si ya no existe, continúa)
    await this.authService.deleteUser(usuarioId)

    // 3. Eliminar de la base de datos (con onDelete: Cascade esto borra relaciones).
    // Si falla aquí el usuario de Auth ya no existe pero la fila sí: se registra y se
    // propaga el error. Reintentar es seguro porque los pasos 1 y 2 son idempotentes.
    try {
      await this.usuarioRepo.delete(usuarioId)
    } catch (err) {
      this.logger.error(
        { err, usuarioId },
        '[EliminarCuenta] CRÍTICO: usuario borrado de Auth pero falló el borrado en BD. Reintentar la eliminación.'
      )
      throw new DomainError(
        'No se pudo completar la eliminación de la cuenta. Inténtalo de nuevo.',
        500
      )
    }
  }
}
