import { Suscripcion } from '../entities/Suscripcion'

export interface ISuscripcionRepository {
  findByUsuarioId(usuarioId: string): Promise<Suscripcion | null>
  findByExternalCustomerId(customerId: string): Promise<Suscripcion | null>
  create(data: Partial<Suscripcion>): Promise<Suscripcion>
  update(id: string, data: Partial<Suscripcion>): Promise<Suscripcion>
  upsert(
    usuarioId: string,
    data: { update: Partial<Suscripcion>; create: Partial<Suscripcion> }
  ): Promise<Suscripcion>
  delete(id: string): Promise<void>
  activarSuscripcionTransaccional(
    usuarioId: string,
    customerId: string,
    subscriptionId: string
  ): Promise<void>
  cancelarSuscripcionTransaccional(suscripcionId: string, usuarioId: string): Promise<void>
  actualizarEstadoTransaccional(
    suscripcionId: string,
    usuarioId: string,
    estado: string,
    esPremium: boolean
  ): Promise<void>
}
