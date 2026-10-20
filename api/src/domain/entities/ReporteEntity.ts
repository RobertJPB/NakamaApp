import { DomainError } from '../errors/DomainError'
import { Reporte } from './Reporte'

type EstadoReporte = 'PENDIENTE' | 'RESUELTO' | 'RECHAZADO'

/**
 * Entidad de dominio para Reporte de contenido.
 *
 * Encapsula el flujo de moderación: un reporte se crea como PENDIENTE,
 * y solo un administrador puede resolverlo o rechazarlo.
 * Un reporte resuelto/rechazado es inmutable.
 */
export class ReporteEntity {
  private props: Reporte

  constructor(props: Partial<Reporte> & { id: string }) {
    this.props = {
      reportadorId: '',
      tipoContenido: 'OTRO',
      motivo: '',
      estado: 'PENDIENTE',
      creadoEn: new Date(),
      actualizadoEn: new Date(),
      ...props,
    } as Reporte
  }

  // ─── Getters ──────────────────────────────────────────────────────────────

  get id(): string {
    return this.props.id
  }

  get reportadorId(): string {
    return this.props.reportadorId
  }

  get reportadoId(): string | undefined {
    return this.props.reportadoId
  }

  get tipoContenido(): string {
    return this.props.tipoContenido
  }

  get contenidoId(): string | undefined {
    return this.props.contenidoId
  }

  get motivo(): string {
    return this.props.motivo
  }

  get estado(): EstadoReporte {
    return this.props.estado
  }

  get resueltoPorId(): string | undefined {
    return this.props.resueltoPorId
  }

  get notasAdmin(): string | undefined {
    return this.props.notasAdmin
  }

  // ─── Consultas de estado ──────────────────────────────────────────────────

  esPendiente(): boolean {
    return this.props.estado === 'PENDIENTE'
  }

  estaResuelto(): boolean {
    return this.props.estado === 'RESUELTO'
  }

  estaRechazado(): boolean {
    return this.props.estado === 'RECHAZADO'
  }

  /** Un reporte cerrado no puede ser modificado. */
  estaCerrado(): boolean {
    return this.estaResuelto() || this.estaRechazado()
  }

  /**
   * Valida que un usuario pueda accionar sobre el reporte.
   * Solo usuarios con rol ADMIN o MOD pueden gestionar reportes.
   */
  static puedeGestionar(rolUsuario: string): boolean {
    return rolUsuario === 'ADMIN' || rolUsuario === 'MOD'
  }

  puedeGestionarLo(rolUsuario: string): boolean {
    return ReporteEntity.puedeGestionar(rolUsuario)
  }

  // ─── Comandos ─────────────────────────────────────────────────────────────

  /**
   * Resuelve el reporte, marcándolo como atendido con notas del administrador.
   * Solo puede hacerse sobre reportes PENDIENTE.
   */
  resolver(adminId: string, rolAdmin: string, notasAdmin?: string): void {
    this.assertPuedeGestionar(adminId, rolAdmin)
    this.assertNoCerrado()

    this.props.estado = 'RESUELTO'
    this.props.resueltoPorId = adminId
    this.props.notasAdmin = notasAdmin
    this.props.actualizadoEn = new Date()
  }

  /**
   * Rechaza el reporte, indicando que no procede según las normas.
   * Solo puede hacerse sobre reportes PENDIENTE.
   */
  rechazar(adminId: string, rolAdmin: string, notasAdmin?: string): void {
    this.assertPuedeGestionar(adminId, rolAdmin)
    this.assertNoCerrado()

    this.props.estado = 'RECHAZADO'
    this.props.resueltoPorId = adminId
    this.props.notasAdmin = notasAdmin
    this.props.actualizadoEn = new Date()
  }

  // ─── Validaciones internas ────────────────────────────────────────────────

  private assertPuedeGestionar(adminId: string, rolAdmin: string): void {
    if (!this.puedeGestionarLo(rolAdmin)) {
      throw new DomainError(`El usuario ${adminId} no tiene permisos para gestionar reportes`, 403)
    }
  }

  private assertNoCerrado(): void {
    if (this.estaCerrado()) {
      throw new DomainError(
        `El reporte ya está ${this.props.estado.toLowerCase()} y no puede modificarse`,
        409
      )
    }
  }

  toData(): Reporte {
    return { ...this.props }
  }
}
