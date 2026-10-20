import { DomainError } from '../errors/DomainError'
import { Suscripcion } from './Suscripcion'

/**
 * Entidad de dominio para Suscripcion (Nakama Plus).
 *
 * Encapsula las reglas de negocio del ciclo de vida de una suscripción:
 * activación, cancelación, vencimiento y renovación.
 */
export class SuscripcionEntity {
  private props: Suscripcion

  constructor(props: Partial<Suscripcion> & { usuarioId: string }) {
    this.props = {
      id: '',
      estado: 'inactiva',
      plan: 'plus',
      proveedor: 'stripe',
      renovacionAutomatica: false,
      creadoEn: new Date(),
      actualizadoEn: new Date(),
      ...props,
    } as Suscripcion
  }

  // ─── Getters ──────────────────────────────────────────────────────────────

  get id(): string {
    return this.props.id
  }

  get usuarioId(): string {
    return this.props.usuarioId
  }

  get estado(): string {
    return this.props.estado
  }

  get plan(): string {
    return this.props.plan
  }

  get proveedor(): string {
    return this.props.proveedor
  }

  get renovacionAutomatica(): boolean {
    return this.props.renovacionAutomatica
  }

  get fechaFin(): Date | null | undefined {
    return this.props.fechaFin
  }

  get externalSubscriptionId(): string | null | undefined {
    return this.props.externalSubscriptionId
  }

  get externalCustomerId(): string | null | undefined {
    return this.props.externalCustomerId
  }

  // ─── Consultas de estado ──────────────────────────────────────────────────

  /** La suscripción está activa si su estado es 'activa' y no ha vencido. */
  estaActiva(): boolean {
    if (this.props.estado !== 'activa') return false
    if (this.props.fechaFin && new Date() > this.props.fechaFin) return false
    return true
  }

  /** La suscripción está vencida si tiene fechaFin en el pasado. */
  estaVencida(): boolean {
    return !!this.props.fechaFin && new Date() > this.props.fechaFin
  }

  /** La suscripción fue cancelada por el usuario pero puede seguir vigente hasta fechaFin. */
  estaCancelada(): boolean {
    return this.props.estado === 'cancelada'
  }

  /**
   * La suscripción puede renovarse si está activa y tiene renovación automática activada.
   * No aplica a suscripciones ya canceladas o vencidas.
   */
  puedeRenovar(): boolean {
    return this.estaActiva() && this.props.renovacionAutomatica
  }

  /**
   * La suscripción sigue dando acceso Premium aunque esté cancelada,
   * siempre que no haya vencido (período pagado restante).
   */
  tieneAccesoPremium(): boolean {
    return this.estaActiva() || (this.estaCancelada() && !this.estaVencida())
  }

  // ─── Comandos (mutaciones de estado) ─────────────────────────────────────

  /**
   * Activa la suscripción con una nueva fecha de fin opcional.
   * Solo se puede activar desde estado 'inactiva', 'cancelada' o 'vencida'.
   */
  activar(fechaFin?: Date): void {
    this.props.estado = 'activa'
    this.props.renovacionAutomatica = true
    if (fechaFin) {
      this.props.fechaFin = fechaFin
    }
    this.props.actualizadoEn = new Date()
  }

  /**
   * Cancela la suscripción: se desactiva la renovación automática.
   * El acceso Premium se mantiene hasta que venza la fechaFin.
   */
  cancelar(): void {
    if (!this.estaActiva()) {
      throw new DomainError('No se puede cancelar una suscripción que no está activa', 400)
    }
    this.props.estado = 'cancelada'
    this.props.renovacionAutomatica = false
    this.props.actualizadoEn = new Date()
  }

  /**
   * Forzado de cancelación por parte de un proveedor externo (ej. Stripe webhook).
   */
  forzarCancelacion(): void {
    this.props.estado = 'cancelada'
    this.props.renovacionAutomatica = false
    this.props.actualizadoEn = new Date()
  }

  /**
   * Marca la suscripción como impaga (ej. tras intento fallido de cobro).
   */
  marcarImpaga(): void {
    this.props.estado = 'impaga'
    this.props.actualizadoEn = new Date()
  }

  /**
   * Marca la suscripción como vencida (llamado por el webhook de Stripe
   * o el job de limpieza al detectar que fechaFin ha pasado).
   */
  marcarVencida(): void {
    this.props.estado = 'vencida'
    this.props.renovacionAutomatica = false
    this.props.actualizadoEn = new Date()
  }

  /**
   * Renueva la suscripción extendiendo la fecha de fin.
   * Solo permitido si la renovación automática está activa.
   */
  renovar(nuevaFechaFin: Date): void {
    if (!this.props.renovacionAutomatica) {
      throw new DomainError('La suscripción no tiene renovación automática activada', 400)
    }
    if (nuevaFechaFin <= new Date()) {
      throw new DomainError('La nueva fecha de fin debe ser futura', 400)
    }
    this.props.estado = 'activa'
    this.props.fechaFin = nuevaFechaFin
    this.props.actualizadoEn = new Date()
  }

  toData(): Suscripcion {
    return { ...this.props }
  }
}
