import {
  IUsuarioBloqueosRepository,
  IUsuarioCrudRepository,
} from '../../../domain/repositories/IUsuarioRepository'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { IFeedCache } from '../../../domain/cache/IFeedCache'
import { DomainError } from '../../../domain/errors/DomainError'
import { env } from '../../../config/env'

export interface ObtenerFeedDTO {
  usuarioId: string
  cursor?: string | null
  limit?: number
}

export class ObtenerFeed {
  private inFlight = new Map<string, Promise<Record<string, unknown>[]>>()

  constructor(
    private readonly usuarioRepo: IUsuarioCrudRepository & IUsuarioBloqueosRepository,
    private readonly resenaRepo: IResenaRepository,
    private readonly feedCache: IFeedCache
  ) {}

  async execute(dto: ObtenerFeedDTO) {
    const limit = dto.limit ?? 20
    const cursor = dto.cursor ?? null

    const cacheDisabled = env.DISABLE_CACHE === true
    if (!cursor && !cacheDisabled) {
      const cached = await this.feedCache.get(dto.usuarioId)
      if (cached) return cached

      const pending = this.inFlight.get(dto.usuarioId)
      if (pending) return pending
    }

    const fetchPromise = (async () => {
      try {
        const [usuario, blockedIds] = await Promise.all([
          this.usuarioRepo.findById(dto.usuarioId),
          this.usuarioRepo.getBloqueados(dto.usuarioId),
        ])
        if (!usuario) throw new DomainError('Usuario no encontrado', 404)

        const feed = await this.resenaRepo.findFeedByUsuario(
          dto.usuarioId,
          cursor,
          limit,
          blockedIds
        )

        if (!cursor && !cacheDisabled) {
          await this.feedCache.set(dto.usuarioId, feed)
        }

        return feed
      } finally {
        if (!cursor && !cacheDisabled) {
          this.inFlight.delete(dto.usuarioId)
        }
      }
    })()

    if (!cursor && !cacheDisabled) {
      this.inFlight.set(dto.usuarioId, fetchPromise)
    }

    return fetchPromise
  }
}
