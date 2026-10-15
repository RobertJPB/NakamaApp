import { Comunidad, TipoComunidad } from '@nakama/shared'
import { DomainError } from '../errors/DomainError'

export class ComunidadEntity {
  private props: Comunidad

  constructor(props: Comunidad) {
    this.props = { ...props }
  }

  get id(): string {
    return this.props.id
  }

  get nombre(): string {
    return this.props.nombre
  }

  get descripcion(): string | undefined {
    return this.props.descripcion
  }

  get tipo(): TipoComunidad {
    return this.props.tipo
  }

  get esPrivada(): boolean {
    return Boolean(this.props.esPrivada)
  }

  get totalMiembros(): number {
    return this.props.totalMiembros
  }

  get creadoPor(): string | undefined {
    return this.props.creadoPor
  }

  esCreador(usuarioId: string): boolean {
    return this.props.creadoPor === usuarioId
  }

  puedeSalir(usuarioId: string): boolean {
    return !this.esCreador(usuarioId)
  }

  requiereSolicitudAprobacion(conInvitacion = false): boolean {
    return Boolean(this.props.esPrivada) && !conInvitacion
  }

  validarNombre(nombre: string): void {
    const trimmed = nombre.trim()
    if (!trimmed) {
      throw new DomainError('El nombre de la comunidad es obligatorio', 400)
    }
    if (trimmed.length < 3 || trimmed.length > 80) {
      throw new DomainError('El nombre debe tener entre 3 y 80 caracteres', 400)
    }
  }

  validarDescripcion(descripcion?: string): void {
    if (descripcion && descripcion.length > 1000) {
      throw new DomainError('La descripción no puede exceder 1000 caracteres', 400)
    }
  }

  actualizarDetalles(cambios: {
    nombre?: string
    descripcion?: string
    imagenUrl?: string
    bannerUrl?: string
    tipo?: TipoComunidad
    esPrivada?: boolean
  }): void {
    if (cambios.nombre !== undefined) {
      this.validarNombre(cambios.nombre)
      this.props.nombre = cambios.nombre.trim()
    }

    if (cambios.descripcion !== undefined) {
      this.validarDescripcion(cambios.descripcion)
      this.props.descripcion = cambios.descripcion
    }

    if (cambios.imagenUrl !== undefined) this.props.imagenUrl = cambios.imagenUrl
    if (cambios.bannerUrl !== undefined) this.props.bannerUrl = cambios.bannerUrl
    if (cambios.tipo !== undefined) this.props.tipo = cambios.tipo
    if (cambios.esPrivada !== undefined) this.props.esPrivada = cambios.esPrivada
  }

  incrementarMiembros(): void {
    this.props.totalMiembros++
  }

  decrementarMiembros(): void {
    this.props.totalMiembros = Math.max(0, this.props.totalMiembros - 1)
  }

  toData(): Comunidad {
    return { ...this.props }
  }
}
