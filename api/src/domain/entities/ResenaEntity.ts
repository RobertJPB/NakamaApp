import { DomainError } from '../errors/DomainError'
import { Calificacion } from '../value-objects/Calificacion'

export interface ResenaEntityProps {
  id: string
  usuarioId: string
  animeId: string
  calificacion: number
  contenido?: string | null
  contieneSpoiler: boolean
  esPublica: boolean
  fechaVisto?: Date | null
  etiquetas?: string[]
  likes?: number
  creadoEn: Date
  editadoEn?: Date | null
}

export class ResenaEntity {
  private props: ResenaEntityProps

  constructor(props: ResenaEntityProps) {
    this.props = { ...props }
  }

  get id() {
    return this.props.id
  }
  get usuarioId() {
    return this.props.usuarioId
  }
  get animeId() {
    return this.props.animeId
  }
  get calificacion() {
    return this.props.calificacion
  }
  get contenido() {
    return this.props.contenido
  }
  get contieneSpoiler() {
    return this.props.contieneSpoiler
  }
  get esPublica() {
    return this.props.esPublica
  }
  get etiquetas() {
    return this.props.etiquetas ?? []
  }

  puedeSerEditadaPor(usuarioId: string): boolean {
    return this.props.usuarioId === usuarioId
  }

  puedeSerEliminadaPor(usuarioId: string): boolean {
    return this.props.usuarioId === usuarioId
  }

  editar(usuarioId: string, payload: Partial<ResenaEntityProps>): void {
    if (!this.puedeSerEditadaPor(usuarioId)) {
      throw new DomainError('No estás autorizado para editar esta reseña', 403)
    }

    if (payload.calificacion !== undefined) {
      this.props.calificacion = new Calificacion(payload.calificacion).value
    }

    if (payload.contenido !== undefined) this.props.contenido = payload.contenido
    if (payload.contieneSpoiler !== undefined) this.props.contieneSpoiler = payload.contieneSpoiler
    if (payload.esPublica !== undefined) this.props.esPublica = payload.esPublica
    if (payload.etiquetas !== undefined) this.props.etiquetas = payload.etiquetas

    this.props.editadoEn = new Date()
  }

  toData() {
    return { ...this.props }
  }
}
