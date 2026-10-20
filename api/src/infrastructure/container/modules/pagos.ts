import { usuarioRepo } from '../repositories'
import { stripeService, procesarEventoStripe } from '../services'
import { CrearCheckoutSession } from '../../../application/usecases/pagos/CrearCheckoutSession'

export const crearCheckoutSession = new CrearCheckoutSession(usuarioRepo, stripeService)

export const pagosModule = {
  crearCheckoutSession,
  procesarEventoStripe,
  stripeService,
}
