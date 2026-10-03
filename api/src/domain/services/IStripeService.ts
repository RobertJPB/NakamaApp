export interface IStripeService {
  crearCheckoutSession(usuarioId: string, email: string): Promise<string | null>
  procesarWebhook(firma: string, rawBody: Buffer): Promise<void>
  cancelarSuscripcion(subscriptionId: string): Promise<void>
}
