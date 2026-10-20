import { DomainError } from '../errors/DomainError'
import { Coleccion } from './Coleccion'

/**
 * Entidad de dominio para Coleccion de animes.
 *
 * Distingue entre colecciones editoriales (creadas por el equipo de Nakama)
 * y colecciones de usuario. Encapsula reglas de visibilidad, propiedad y límites.
 *
 * Límite de negocio: los usuarios no Premium pueden tener hasta 10 colecciones.
 */
const MAX_COLECCIONES_FREE = 10

export class ColeccionEntity {
  private props: Coleccion

  constructor(props: Partial<Coleccion> & { titulo: string }) {
    this.validarTitulo(props.titulo)
    this.props = {
      id: '',
      esEditorial: false,
      esPublica: true,
      totalAnimes: 0,
      creadoEn: new Date(),
      actualizadoEn: new Date(),
      ...props,
      titulo: props.titulo.trim(),
    } as Coleccion
  }

  // ─── Getters ──────────────────────────────────────────────────────────────

  get id(): string {
    return this.props.id
  }

  get usuarioId(): string | undefined {
    return this.props.usuarioId
  }

  get titulo(): string {
    return this.props.titulo
  }

  get descripcion(): string | undefined {
    return this.props.descripcion
  }

  get imagenUrl(): string | undefined {
    return this.props.imagenUrl
  }

  get esEditorial(): boolean {
    return this.props.esEditorial
  }

  get esPublica(): boolean {
    return this.props.esPublica
  }

  get totalAnimes(): number {
    return this.props.totalAnimes
  }

  // ─── Consultas ────────────────────────────────────────────────────────────

  /** Las colecciones editoriales son siempre visibles, las de usuario dependen de esPublica. */
  esVisible(): boolean {
    return this.props.esPublica || this.props.esEditorial
  }

  /**
   * Determina si un usuario puede editar esta colección.
   * Los admins pueden editar las editoriales; los usuarios solo las suyas.
   */
  puedeEditar(usuarioId: string, esAdmin = false): boolean {
    if (this.props.esEditorial) return esAdmin
    return this.props.usuarioId === usuarioId
  }

  /** Solo el propietario o un admin puede eliminar una colección. */
  puedeEliminar(usuarioId: string, esAdmin = false): boolean {
    return this.puedeEditar(usuarioId, esAdmin)
  }

  /** Un usuario puede ver la colección si es pública, editorial, o él es el propietario. */
  puedeVer(usuarioId?: string): boolean {
    if (this.props.esPublica || this.props.esEditorial) return true
    return !!usuarioId && this.props.usuarioId === usuarioId
  }

  /** Valida si se puede crear una nueva colección según el límite del plan. */
  static validarLimiteColecciones(totalActual: number, esPremium: boolean): void {
    if (!esPremium && totalActual >= MAX_COLECCIONES_FREE) {
      throw new DomainError(
        `Has alcanzado el límite de ${MAX_COLECCIONES_FREE} colecciones. Obtén Nakama Plus para crear ilimitadas.`,
        403
      )
    }
  }

  // ─── Comandos ─────────────────────────────────────────────────────────────

  /** Actualiza los metadatos de la colección tras validar permisos. */
  actualizarDetalles(
    usuarioId: string,
    esAdmin: boolean,
    cambios: {
      titulo?: string
      descripcion?: string
      imagenUrl?: string
      esPublica?: boolean
    }
  ): void {
    if (!this.puedeEditar(usuarioId, esAdmin)) {
      throw new DomainError('No tienes permisos para editar esta colección', 403)
    }
    this.validarTitulo(cambios.titulo ?? this.props.titulo)

    if (cambios.titulo !== undefined) this.props.titulo = cambios.titulo.trim()
    if (cambios.descripcion !== undefined) this.props.descripcion = cambios.descripcion
    if (cambios.imagenUrl !== undefined) this.props.imagenUrl = cambios.imagenUrl
    if (cambios.esPublica !== undefined) this.props.esPublica = cambios.esPublica
    this.props.actualizadoEn = new Date()
  }

  /** Incrementa el contador de animes tras agregar uno. */
  incrementarAnimes(): void {
    this.props.totalAnimes++
    this.props.actualizadoEn = new Date()
  }

  /** Decrementa el contador de animes tras quitar uno (mínimo 0). */
  decrementarAnimes(): void {
    this.props.totalAnimes = Math.max(0, this.props.totalAnimes - 1)
    this.props.actualizadoEn = new Date()
  }

  // ─── Validaciones ─────────────────────────────────────────────────────────

  private validarTitulo(titulo: string): void {
    const t = titulo.trim()
    if (!t) throw new DomainError('El título de la colección no puede estar vacío', 400)
    if (t.length > 100) throw new DomainError('El título no puede superar 100 caracteres', 400)
  }

  toData(): Coleccion {
    return { ...this.props }
  }
}
