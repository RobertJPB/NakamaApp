import { IUsuarioCrudRepository } from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export interface ExportarDatosUsuarioResult {
  exportadoEn: string
  perfil: {
    username: string
    email: string
    nombreDisplay: string
    bio?: string | null
    sitioWeb?: string | null
    creadoEn: Date
  }
  resenas: unknown[]
  biblioteca: unknown[]
  listas: unknown[]
}

/**
 * Caso de uso: exportar todos los datos personales de un usuario en JSON.
 * Cumple con el derecho de portabilidad de datos (Art. 20 GDPR / Art. 6 LOPDGDD).
 * No importa Prisma directamente; delega la consulta al repositorio.
 */
export class ExportarDatosUsuario {
  constructor(private readonly usuarioRepo: IUsuarioCrudRepository) {}

  async execute(userId: string): Promise<ExportarDatosUsuarioResult> {
    const usuario = await this.usuarioRepo.findById(userId)
    if (!usuario) {
      throw new DomainError('Usuario no encontrado', 404)
    }

    const { resenas, biblioteca, listas } = await this.usuarioRepo.exportarDatos(userId)

    return {
      exportadoEn: new Date().toISOString(),
      perfil: {
        username: usuario.username,
        email: usuario.email,
        nombreDisplay: usuario.nombreDisplay,
        bio: usuario.bio,
        sitioWeb: usuario.sitioWeb,
        creadoEn: usuario.creadoEn,
      },
      resenas,
      biblioteca,
      listas,
    }
  }
}
