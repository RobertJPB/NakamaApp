import { IUsuarioCrudRepository } from '../../../domain/repositories/IUsuarioRepository'
import { ISuscripcionRepository } from '../../../domain/repositories/ISuscripcionRepository'
import { SuscripcionEntity } from '../../../domain/entities/SuscripcionEntity'
import { ILogger, NoopLogger } from '../../ports/ILogger'

export interface ProcesarEventoStripeInput {
  tipo: string
  usuarioId?: string
  customerId?: string
  subscriptionId?: string
  status?: string
}

/**
 * Caso de uso para la orquestación de eventos de suscripción de Stripe.
 *
 * Mueve la lógica y reglas de negocio fuera de la capa de infraestructura
 * hacia la capa de aplicación, usando SuscripcionEntity para gobernar las
 * transiciones de estado, permisos y accesos premium.
 */
export class ProcesarEventoStripe {
  private readonly logger: ILogger

  constructor(
    private readonly usuarioRepo: IUsuarioCrudRepository,
    private readonly suscripcionRepo: ISuscripcionRepository,
    logger?: ILogger
  ) {
    this.logger = logger || new NoopLogger()
  }

  async execute(input: ProcesarEventoStripeInput): Promise<void> {
    const { tipo, usuarioId, customerId, subscriptionId, status } = input

    if (tipo === 'checkout.session.completed') {
      if (!usuarioId || !customerId || !subscriptionId) return

      const user = await this.usuarioRepo.findById(usuarioId)
      if (!user) return

      const suscripcionActual = await this.suscripcionRepo.findByUsuarioId(usuarioId)
      const entidad = suscripcionActual
        ? new SuscripcionEntity(suscripcionActual)
        : new SuscripcionEntity({
            usuarioId,
            estado: 'inactiva',
            plan: 'plus',
            proveedor: 'stripe',
          })

      const yaEstaActiva = entidad.estaActiva() && entidad.externalSubscriptionId === subscriptionId

      if (!yaEstaActiva) {
        entidad.activar()
        await this.usuarioRepo.update(usuarioId, { esPremium: entidad.tieneAccesoPremium() })
        await this.suscripcionRepo.upsert(usuarioId, {
          update: {
            estado: entidad.estado,
            externalCustomerId: customerId,
            externalSubscriptionId: subscriptionId,
          },
          create: {
            usuarioId,
            estado: entidad.estado,
            externalCustomerId: customerId,
            externalSubscriptionId: subscriptionId,
            proveedor: 'stripe',
            plan: 'plus',
          },
        })
        this.logger.info(`[ProcesarEventoStripe] Suscripción activada para el usuario ${usuarioId}`)
      }
    } else if (tipo === 'customer.subscription.deleted') {
      if (!customerId) return

      const suscripcion = await this.suscripcionRepo.findByExternalCustomerId(customerId)
      if (!suscripcion) return

      const entidad = new SuscripcionEntity(suscripcion)
      if (entidad.estaActiva()) {
        entidad.cancelar()
      } else {
        entidad.forzarCancelacion()
      }

      await this.usuarioRepo.update(suscripcion.usuarioId, { esPremium: false })
      await this.suscripcionRepo.update(suscripcion.id, {
        estado: entidad.estado,
        externalSubscriptionId: null,
      })
      this.logger.info(
        `[ProcesarEventoStripe] Suscripción cancelada para el usuario ${suscripcion.usuarioId}`
      )
    } else if (tipo === 'customer.subscription.updated') {
      if (!customerId) return

      const suscripcion = await this.suscripcionRepo.findByExternalCustomerId(customerId)
      if (!suscripcion) return

      const entidad = new SuscripcionEntity(suscripcion)
      let esPremium = true

      if (status === 'canceled' || status === 'unpaid') {
        if (entidad.estaActiva()) {
          entidad.cancelar()
        } else {
          entidad.forzarCancelacion()
        }
        esPremium = false
      } else if (status === 'past_due') {
        entidad.marcarImpaga()
        // Período de gracia temporal: mantenemos esPremium mientras dure la gracia
        esPremium = true
      } else if (status === 'active') {
        entidad.activar()
        esPremium = true
      }

      await this.usuarioRepo.update(suscripcion.usuarioId, { esPremium })
      await this.suscripcionRepo.update(suscripcion.id, { estado: entidad.estado })
      this.logger.info(
        `[ProcesarEventoStripe] Suscripción actualizada a ${entidad.estado} para el usuario ${suscripcion.usuarioId}`
      )
    } else if (tipo === 'invoice.payment_failed') {
      if (!customerId) return

      const suscripcion = await this.suscripcionRepo.findByExternalCustomerId(customerId)
      if (!suscripcion) return

      const entidad = new SuscripcionEntity(suscripcion)
      entidad.marcarImpaga()

      // Período de gracia: marcamos la suscripción como impaga pero mantenemos premium temporal
      await this.usuarioRepo.update(suscripcion.usuarioId, { esPremium: true })
      await this.suscripcionRepo.update(suscripcion.id, { estado: entidad.estado })
      this.logger.info(
        `[ProcesarEventoStripe] Pago fallido, suscripción impaga para el usuario ${suscripcion.usuarioId}`
      )
    }
  }
}
