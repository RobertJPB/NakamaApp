import { IFeedRepository } from '../../../domain/repositories/IFeedRepository'
import { IUsuarioBloqueosRepository } from '../../../domain/repositories/IUsuarioRepository'
import { IFeedCache } from '../../../domain/cache/IFeedCache'
import { DomainError } from '../../../domain/errors/DomainError'
import { IEventBus } from '../../../domain/events/IEventBus'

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
  constructor(
    private readonly feedRepo: IFeedRepository,
    private readonly eventBus: IEventBus
  ) {}
  async execute(id: string, usuarioId: string) {
    const res = await this.feedRepo.toggleLike(id, usuarioId)
    if (res.accion === 'liked' && res.autorId && res.autorId !== usuarioId) {
      await this.eventBus.publish({
        eventName: 'publicacion.likeada',
        occurredOn: new Date(),
        publicacionId: id,
        autorId: res.autorId,
        usuarioId,
      })
    }
    return { accion: res.accion }
  }
}

export class ObtenerComentarios {
  constructor(
    private readonly feedRepo: IFeedRepository,
    private readonly usuarioRepo?: IUsuarioBloqueosRepository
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
  constructor(
    private readonly feedRepo: IFeedRepository,
    private readonly eventBus: IEventBus
  ) {}
  async execute(dto: {
    tipo: string
    id: string
    usuarioId: string
    contenido: string
    padreId?: string
  }) {
    const res = await this.feedRepo.crearComentario(dto)
    const resObj = res as Record<string, unknown> | null | undefined
    const autorId = resObj?.autorObjetivoId as string | undefined
    if (autorId && autorId !== dto.usuarioId) {
      await this.eventBus.publish({
        eventName: 'comentario.creado',
        occurredOn: new Date(),
        tipo: dto.tipo,
        referenciaId: dto.id,
        autorId,
        usuarioId: dto.usuarioId,
        contenido: dto.contenido,
      })
    }
    const { autorObjetivoId: _, ...comentario } = resObj || {}
    return comentario
  }
}

export class EliminarComentario {
  constructor(
    private readonly feedRepo: IFeedRepository,
    private readonly feedCache?: IFeedCache
  ) {}
  async execute(tipo: string, id: string, comentarioId: string, usuarioId: string) {
    await this.feedRepo.eliminarComentario(tipo, id, comentarioId, usuarioId)
    // El feed cacheado incluye los primeros comentarios: sin esto el borrado tarda en verse
    await this.feedCache?.invalidate(usuarioId)
  }
}

export class ToggleLikeComentario {
  constructor(private readonly feedRepo: IFeedRepository) {}
  async execute(tipo: string, id: string, comentarioId: string, usuarioId: string) {
    return this.feedRepo.toggleLikeComentario(tipo, id, comentarioId, usuarioId)
  }
}

export class ObtenerComentariosPaginados {
  constructor(
    private readonly feedRepo: IFeedRepository,
    private readonly usuarioRepo?: IUsuarioBloqueosRepository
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
