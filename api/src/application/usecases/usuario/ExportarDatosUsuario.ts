import {
  IUsuarioCrudRepository,
  ExportarDatosResult,
} from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export interface ExportarDatosUsuarioResult extends ExportarDatosResult {
  exportadoEn: string
  perfil: {
    username: string
    email: string
    nombreDisplay: string
    bio?: string | null
    sitioWeb?: string | null
    creadoEn: Date
  }
}

/**
 * Caso de uso: exportar todos los datos personales de un usuario en JSON.
 * Cumple con el derecho de portabilidad de datos (Art. 20 RGPD / GDPR).
 * No importa Prisma directamente; delega la consulta al repositorio.
 */
export class ExportarDatosUsuario {
  constructor(private readonly usuarioRepo: IUsuarioCrudRepository) {}

  async execute(userId: string): Promise<ExportarDatosUsuarioResult> {
    const usuario = await this.usuarioRepo.findById(userId)
    if (!usuario) {
      throw new DomainError('Usuario no encontrado', 404)
    }

    const datos = await this.usuarioRepo.exportarDatos(userId)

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
      ...datos,
    }
  }
}
