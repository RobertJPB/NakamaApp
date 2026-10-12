import { IFeedRepository } from '../../../domain/repositories/IFeedRepository'
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository'
import { IFeedCache } from '../../../domain/cache/IFeedCache'
import { DomainError } from '../../../domain/errors/DomainError'

export class CrearPublicacionFeed {
  constructor(
    private readonly feedRepo: IFeedRepository,
    private readonly feedCache: IFeedCache
  ) {}
  async execute(dto: {
    usuarioId: string
    contenido?: string
    tema?: string
    soloAmigos?: boolean
    tipo?: string
    opciones?: string[]
    imagenUrl?: string
  }) {
    if (dto.opciones) {
      if (dto.opciones.length < 2)
        throw new DomainError('Encuesta necesita al menos 2 opciones', 400)
    }

    const result = await this.feedRepo.crearPublicacion(dto)
    await this.feedCache.invalidate(dto.usuarioId)
    return result
  }
}

export class EliminarPublicacionFeed {
  constructor(private readonly feedRepo: IFeedRepository) {}
  async execute(id: string, usuarioId: string) {
    await this.feedRepo.eliminarPublicacion(id, usuarioId)
  }
}

export class EliminarFeedResena {
  constructor(private readonly feedRepo: IFeedRepository) {}
  async execute(referenciaId: string, usuarioId: string) {
    await this.feedRepo.eliminarFeedResena(referenciaId, usuarioId)
  }
}

export class ToggleLikePublicacion {
  constructor(private readonly feedRepo: IFeedRepository) {}
  async execute(id: string, usuarioId: string) {
    return this.feedRepo.toggleLike(id, usuarioId)
  }
}

export class ObtenerComentarios {
  constructor(
    private readonly feedRepo: IFeedRepository,
    private readonly usuarioRepo?: IUsuarioRepository
  ) {}
  async execute(tipo: string, id: string, usuarioIdOrBlocked?: string | string[]) {
    let blockedIds: string[] = []
    if (Array.isArray(usuarioIdOrBlocked)) {
      blockedIds = usuarioIdOrBlocked
    } else if (usuarioIdOrBlocked && this.usuarioRepo) {
      blockedIds = await this.usuarioRepo.getBloqueados(usuarioIdOrBlocked)
    }
    return this.feedRepo.obtenerComentarios(tipo, id, blockedIds)
  }
}

export class CrearComentario {
  constructor(private readonly feedRepo: IFeedRepository) {}
  async execute(dto: {
    tipo: string
    id: string
    usuarioId: string
    contenido: string
    padreId?: string
  }) {
    return this.feedRepo.crearComentario(dto)
  }
}

export class EliminarComentario {
  constructor(private readonly feedRepo: IFeedRepository) {}
  async execute(tipo: string, id: string, comentarioId: string, usuarioId: string) {
    await this.feedRepo.eliminarComentario(tipo, id, comentarioId, usuarioId)
  }
}

export class ObtenerComentariosPaginados {
  constructor(
    private readonly feedRepo: IFeedRepository,
    private readonly usuarioRepo?: IUsuarioRepository
  ) {}
  async execute(
    tipo: string,
    id: string,
    cursor: string | null,
    limit: number,
    usuarioIdOrBlocked?: string | string[]
  ) {
    let blockedIds: string[] = []
    if (Array.isArray(usuarioIdOrBlocked)) {
      blockedIds = usuarioIdOrBlocked
    } else if (usuarioIdOrBlocked && this.usuarioRepo) {
      blockedIds = await this.usuarioRepo.getBloqueados(usuarioIdOrBlocked)
    }
    return this.feedRepo.obtenerComentariosPaginados(tipo, id, cursor, limit, blockedIds)
  }
}
