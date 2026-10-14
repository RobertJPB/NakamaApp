import { IUseCase } from '../../interfaces/IUseCase'
import { IUsuarioCrudRepository } from '../../../domain/repositories/IUsuarioRepository'
import { Usuario } from '../../../domain/entities/Usuario'
import { DomainError } from '../../../domain/errors/DomainError'

export interface ActualizarPerfilDTO {
  usuarioId: string
  username?: string
  nombreDisplay?: string
  bio?: string
  sitioWeb?: string
  avatarUrl?: string
  bannerUrl?: string
  marcoUrl?: string
  perfilPrivado?: boolean
  resenasPublicas?: boolean
  listasPublicas?: boolean
  logroDestacadoId?: string
  nameStyleConfig?: {
    color?: string
    gradient?: string
    animation?: string
  }
}

export class ActualizarPerfil implements IUseCase<ActualizarPerfilDTO, Usuario> {
  constructor(private readonly usuarioRepo: IUsuarioCrudRepository) {}

  async execute(input: ActualizarPerfilDTO) {
    const usuario = await this.usuarioRepo.findById(input.usuarioId)
    if (!usuario) throw new DomainError('Usuario no encontrado', 404)

    if (input.username && input.username !== usuario.username) {
      const existing = await this.usuarioRepo.findByUsername(input.username)
      if (existing) {
        throw new DomainError('El username ya está en uso', 400)
      }
    }

    if (input.nameStyleConfig && !usuario.esPremium) {
      throw new DomainError(
        'Solo los usuarios de Nakama Plus pueden personalizar el estilo de su nombre',
        403
      )
    }

    const { usuarioId, ...campos } = input
    return this.usuarioRepo.update(usuarioId, campos)
  }
}
