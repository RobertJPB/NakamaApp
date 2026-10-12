import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'

export class ObtenerResenasRecientes {
  constructor(private readonly resenaRepo: IResenaRepository) {}

  async execute(limit = 8) {
    return this.resenaRepo.findRecientes(limit)
  }
}

export class BuscarResenas {
  constructor(private readonly resenaRepo: IResenaRepository) {}

  async execute(q: string) {
    if (!q || q.trim().length < 2) return []
    return this.resenaRepo.buscar(q.trim())
  }
}

export class ObtenerResenasPorAnime {
  constructor(private readonly resenaRepo: IResenaRepository) {}

  async execute(animeId: string, page = 1, limit = 20) {
    return this.resenaRepo.findByAnimePaginado(animeId, page, limit)
  }
}

export class ObtenerResenasPorUsuario {
  constructor(private readonly resenaRepo: IResenaRepository) {}

  async execute(usuarioId: string, currentUserId?: string) {
    return this.resenaRepo.findByUsuarioPublicas(usuarioId, currentUserId)
  }
}
