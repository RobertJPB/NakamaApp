import { IListaMangaRepository } from '../../../domain/repositories/IListaMangaRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export class ObtenerListaManga {
  constructor(private readonly listaMangaRepo: IListaMangaRepository) {}
  async execute(usuarioId: string) {
    return this.listaMangaRepo.findByUsuario(usuarioId)
  }
}

export class ObtenerStatsManga {
  constructor(private readonly listaMangaRepo: IListaMangaRepository) {}
  async execute(usuarioId: string) {
    return this.listaMangaRepo.getStats(usuarioId)
  }
}

export class AgregarMangaALista {
  constructor(private readonly listaMangaRepo: IListaMangaRepository) {}
  async execute(dto: { usuarioId: string; mangaId: string; estado: string }) {
    return this.listaMangaRepo.upsert({
      usuarioId: dto.usuarioId,
      mangaId: dto.mangaId,
      estados: [dto.estado],
    })
  }
}

export class ActualizarMangaEnLista {
  constructor(private readonly listaMangaRepo: IListaMangaRepository) {}
  async execute(dto: {
    usuarioId: string
    mangaId: string
    estados?: string[]
    capitulosLeidos?: number
    esPrivada?: boolean
    notasPrivadas?: string
  }) {
    const entrada = await this.listaMangaRepo.findEntrada(dto.usuarioId, dto.mangaId)
    if (!entrada) throw new DomainError('Entrada no encontrada', 404)

    return this.listaMangaRepo.upsert({
      usuarioId: dto.usuarioId,
      mangaId: dto.mangaId,
      estados: dto.estados ?? entrada.estados,
      capitulosLeidos: dto.capitulosLeidos ?? entrada.capitulosLeidos,
      esPrivada: dto.esPrivada ?? entrada.esPrivada,
      notasPrivadas: dto.notasPrivadas ?? entrada.notasPrivadas,
    })
  }
}

export class EliminarMangaDeLista {
  constructor(private readonly listaMangaRepo: IListaMangaRepository) {}
  async execute(usuarioId: string, mangaId: string) {
    await this.listaMangaRepo.delete(usuarioId, mangaId)
  }
}

export class ToggleFavoritoManga {
  constructor(private readonly listaMangaRepo: IListaMangaRepository) {}
  async execute(usuarioId: string, mangaId: string) {
    const entrada = await this.listaMangaRepo.findEntrada(usuarioId, mangaId)
    const esFavorito = entrada ? !entrada.esFavorito : true
    await this.listaMangaRepo.upsert({ usuarioId, mangaId, esFavorito })
    return { esFavorito }
  }
}
