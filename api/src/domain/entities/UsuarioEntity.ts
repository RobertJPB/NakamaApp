import { Usuario } from '@nakama/shared'
import { DomainError } from '../errors/DomainError'

export class UsuarioEntity {
  private props: Usuario

  constructor(props: Usuario) {
    this.props = { ...props }
  }

  get id(): string {
    return this.props.id
  }

  get username(): string {
    return this.props.username
  }

  get email(): string {
    return this.props.email
  }

  get role(): 'USER' | 'MOD' | 'ADMIN' {
    return this.props.role
  }

  get esPremium(): boolean {
    return this.props.esPremium
  }

  get plusExpiresAt(): Date | undefined {
    return this.props.plusExpiresAt
  }

  get nameStyleConfig() {
    return this.props.nameStyleConfig
  }

  puedePersonalizarEstiloNombre(): boolean {
    return this.props.esPremium
  }

  esAdmin(): boolean {
    return this.props.role === 'ADMIN'
  }

  puedeModerar(): boolean {
    return this.props.role === 'ADMIN' || this.props.role === 'MOD'
  }

  validarUsername(username: string): void {
    const trimmed = username.trim()
    if (!trimmed) {
      throw new DomainError('El nombre de usuario no puede estar vacío', 400)
    }
    if (trimmed.length < 3 || trimmed.length > 30) {
      throw new DomainError('El nombre de usuario debe tener entre 3 y 30 caracteres', 400)
    }
    const regex = /^[a-zA-Z0-9_-]+$/
    if (!regex.test(trimmed)) {
      throw new DomainError(
        'El nombre de usuario solo puede contener letras, números, guiones y guiones bajos',
        400
      )
    }
  }

  activarPremium(expiraEn?: Date): void {
    this.props.esPremium = true
    this.props.plusExpiresAt = expiraEn
    this.props.actualizadoEn = new Date()
  }

  cancelarPremium(): void {
    this.props.esPremium = false
    this.props.plusExpiresAt = undefined
    this.props.nameStyleConfig = undefined
    this.props.actualizadoEn = new Date()
  }

  actualizarPerfil(cambios: {
    username?: string
    nombreDisplay?: string
    bio?: string
    sitioWeb?: string
    avatarUrl?: string
    bannerUrl?: string
    marcoUrl?: string
    marcoPerfil?: string
    perfilPrivado?: boolean
    resenasPublicas?: boolean
    listasPublicas?: boolean
    logroDestacadoId?: string
    nameStyleConfig?: {
      color?: string
      gradient?: string
      animation?: string
    }
  }): void {
    if (cambios.username !== undefined && cambios.username !== this.props.username) {
      this.validarUsername(cambios.username)
      this.props.username = cambios.username.trim()
    }

    if (cambios.nameStyleConfig !== undefined) {
      if (!this.puedePersonalizarEstiloNombre()) {
        throw new DomainError(
          'Solo los usuarios de Nakama Plus pueden personalizar el estilo de su nombre',
          403
        )
      }
      this.props.nameStyleConfig = cambios.nameStyleConfig
    }

    if (cambios.nombreDisplay !== undefined) this.props.nombreDisplay = cambios.nombreDisplay
    if (cambios.bio !== undefined) this.props.bio = cambios.bio
    if (cambios.sitioWeb !== undefined) this.props.sitioWeb = cambios.sitioWeb
    if (cambios.avatarUrl !== undefined) this.props.avatarUrl = cambios.avatarUrl
    if (cambios.bannerUrl !== undefined) this.props.bannerUrl = cambios.bannerUrl
    if (cambios.marcoUrl !== undefined) this.props.marcoUrl = cambios.marcoUrl
    if (cambios.marcoPerfil !== undefined) this.props.marcoPerfil = cambios.marcoPerfil
    if (cambios.perfilPrivado !== undefined) this.props.perfilPrivado = cambios.perfilPrivado
    if (cambios.resenasPublicas !== undefined) this.props.resenasPublicas = cambios.resenasPublicas
    if (cambios.listasPublicas !== undefined) this.props.listasPublicas = cambios.listasPublicas
    if (cambios.logroDestacadoId !== undefined)
      this.props.logroDestacadoId = cambios.logroDestacadoId

    this.props.actualizadoEn = new Date()
  }

  toData(): Usuario {
    return { ...this.props }
  }
}
