import { DomainError } from '../errors/DomainError'

export interface ContenidoTextoOpciones {
  minLength?: number
  maxLength?: number
  permitirVacio?: boolean
  nombre?: string
}

/**
 * Value Object para contenido de texto (reseñas, publicaciones, comentarios, bios).
 *
 * Garantiza que el texto cumpla las restricciones de longitud del dominio.
 * Se instancia una vez con la configuración del contexto de uso y puede
 * validar múltiples textos con las mismas reglas.
 */
export class ContenidoTexto {
  private readonly valor: string

  constructor(valor: string, opciones: ContenidoTextoOpciones = {}) {
    const {
      minLength = 1,
      maxLength = 10_000,
      permitirVacio = false,
      nombre = 'El texto',
    } = opciones

    const trimmed = valor.trim()

    if (!trimmed && !permitirVacio) {
      throw new DomainError(`${nombre} no puede estar vacío`, 400)
    }

    if (trimmed.length < minLength && !permitirVacio) {
      throw new DomainError(`${nombre} debe tener al menos ${minLength} caracteres`, 400)
    }

    if (trimmed.length > maxLength) {
      throw new DomainError(
        `${nombre} no puede superar ${maxLength.toLocaleString()} caracteres`,
        400
      )
    }

    this.valor = trimmed
  }

  get value(): string {
    return this.valor
  }

  get length(): number {
    return this.valor.length
  }

  toString(): string {
    return this.valor
  }

  equals(other: ContenidoTexto): boolean {
    return this.valor === other.valor
  }
}

// ─── Factories de uso frecuente ───────────────────────────────────────────────

/** Valida el contenido de una reseña (10–5000 caracteres). */
export const ContenidoResena = (valor: string) =>
  new ContenidoTexto(valor, {
    minLength: 10,
    maxLength: 5_000,
    nombre: 'El contenido de la reseña',
  })

/** Valida el contenido de una publicación de feed (1–2000 caracteres). */
export const ContenidoPublicacion = (valor: string) =>
  new ContenidoTexto(valor, {
    minLength: 1,
    maxLength: 2_000,
    nombre: 'El contenido de la publicación',
  })

/** Valida un comentario (1–500 caracteres). */
export const ContenidoComentario = (valor: string) =>
  new ContenidoTexto(valor, { minLength: 1, maxLength: 500, nombre: 'El comentario' })

/** Valida la bio de usuario (hasta 300 caracteres, puede estar vacía). */
export const Bio = (valor: string) =>
  new ContenidoTexto(valor, { minLength: 0, maxLength: 300, permitirVacio: true, nombre: 'La bio' })
