import { IUseCase } from '../../interfaces/IUseCase'
import { IUsuarioCrudRepository } from '../../../domain/repositories/IUsuarioRepository'
import { Usuario } from '../../../domain/entities/Usuario'
import { UsuarioEntity } from '../../../domain/entities/UsuarioEntity'
import { Url } from '../../../domain/value-objects/Url'
import { esBannerPreset, esMarcoPreset } from '../../../domain/value-objects/PresetsPerfil'
import { Bio } from '../../../domain/value-objects/ContenidoTexto'
import { DomainError } from '../../../domain/errors/DomainError'
import {
  COSMETICOS_PLUS_GRATIS_EN_BETA,
  FONDOS_PERFIL,
  MARCOS_PERFIL,
  PREFIJO_FONDO,
} from '../../../domain/value-objects/CosmeticosPerfil'

export interface ActualizarPerfilDTO {
  usuarioId: string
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
}

export class ActualizarPerfil implements IUseCase<ActualizarPerfilDTO, Usuario> {
  constructor(private readonly usuarioRepo: IUsuarioCrudRepository) {}

  async execute(input: ActualizarPerfilDTO) {
    const usuarioData = await this.usuarioRepo.findById(input.usuarioId)
    if (!usuarioData) throw new DomainError('Usuario no encontrado', 404)

    const usuario = new UsuarioEntity(usuarioData)

    if (input.username && input.username !== usuario.username) {
      usuario.validarUsername(input.username)
      const existing = await this.usuarioRepo.findByUsername(input.username)
      if (existing) {
        throw new DomainError('El username ya está en uso', 400)
      }
    }

    if (input.sitioWeb) new Url(input.sitioWeb)
    if (input.avatarUrl) new Url(input.avatarUrl)
    if (input.bannerUrl && !esBannerPreset(input.bannerUrl)) new Url(input.bannerUrl)
    if (input.marcoUrl && !esMarcoPreset(input.marcoUrl)) new Url(input.marcoUrl)
    if (input.bio !== undefined) Bio(input.bio)

    // Fondos y marcos del catálogo: el id tiene que existir y, los de Plus, estar desbloqueados
    const comprobarCosmetico = (c: { nombre: string; premium: boolean } | undefined, tipo: string) => {
      if (!c) throw new DomainError(`${tipo} no válido`, 400)
      if (c.premium && !usuario.esPremium && !COSMETICOS_PLUS_GRATIS_EN_BETA) {
        throw new DomainError(`${tipo} «${c.nombre}» es exclusivo de Nakama Plus`, 403)
      }
    }
    if (input.bannerUrl?.startsWith(PREFIJO_FONDO)) {
      comprobarCosmetico(FONDOS_PERFIL[input.bannerUrl.slice(PREFIJO_FONDO.length)], 'El fondo')
    }
    if (input.marcoPerfil) comprobarCosmetico(MARCOS_PERFIL[input.marcoPerfil], 'El marco')

    const { usuarioId, ...campos } = input
    usuario.actualizarPerfil(campos)

    return this.usuarioRepo.update(usuarioId, campos)
  }
}
