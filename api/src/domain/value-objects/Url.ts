import { DomainError } from '../errors/DomainError'

/**
 * Value Object para URLs de contenido (imágenes, banners, sitios web).
 *
 * Garantiza que la URL sea válida y use un protocolo seguro (https).
 * El protocolo http queda permitido solo en entornos de desarrollo (localhost).
 */
export class Url {
  private readonly valor: string

  constructor(valor: string) {
    const trimmed = valor.trim()
    if (!trimmed) {
      throw new DomainError('La URL no puede estar vacía', 400)
    }

    let parsed: URL
    try {
      parsed = new URL(trimmed)
    } catch {
      throw new DomainError(`URL inválida: "${trimmed}"`, 400)
    }

    const esLocalhost =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname.endsWith('.local')

    if (!['https:', 'http:'].includes(parsed.protocol)) {
      throw new DomainError('La URL debe usar el protocolo http o https', 400)
    }

    if (parsed.protocol === 'http:' && !esLocalhost) {
      throw new DomainError('Las URLs externas deben usar https', 400)
    }

    this.valor = trimmed
  }

  get value(): string {
    return this.valor
  }

  toString(): string {
    return this.valor
  }

  equals(other: Url): boolean {
    return this.valor === other.valor
  }
}
