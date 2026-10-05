import { IAnimeRepository } from '../../../domain/repositories/IAnimeRepository'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { IAnimeExternalService } from '../../interfaces/IAnimeExternalService'
import { DomainError } from '../../../domain/errors/DomainError'
import { ICache } from '../../../domain/cache/ICache'
import { IListaRepository } from '../../../domain/repositories/IListaRepository'

export interface AnimeDetalleDTO {
  id: string
  titulo: string
  sinopsis?: string | null
  imagenUrl?: string | null
  tipo?: string | null
  estado?: string | null
  episodios?: number | null
  calificacionPromedio?: number | null
  popularidad?: number | null
  fechaEstreno?: Date | null
  externalId: string
  generos: string[]
  resenas: any[] // import { Resena } from '@prisma/client'
  stats: {
    viendo: number
    porVer: number
    favoritos: number
  }
}

export class ObtenerDetalleAnime {
  constructor(
    private readonly animeRepo: IAnimeRepository,
    private readonly animeService: IAnimeExternalService,
    private readonly resenaRepo: IResenaRepository,
    private readonly listaRepo: IListaRepository,
    private readonly cache: ICache<string, any>
  ) {}

  async execute(externalId: string): Promise<{ anime: AnimeDetalleDTO; personajes: any[] }> {
    // Devolver desde caché si está disponible (evita upsert + 4 queries de BD)
    const cacheKey = `detalle_exec_${externalId}`
    const cached = this.cache.get(cacheKey)
    if (cached !== undefined) {
      return cached
    }

    // Siempre hacemos el ciclo completo con Kitsu para obtener géneros y personajes actualizados
    // y traducidos. (KitsuService ya tiene su propia caché de 1 hora)
    const animeLocal = await this.animeRepo.findByExternalId(externalId)
    const { anime: datos, personajes, generos } = await this.animeService.obtenerDetalle(externalId)
    if (!datos) throw new DomainError('Anime no encontrado', 404)

    // Si la traducción en vivo falló, usamos la sinopsis local si existe (para no sobrescribir español con inglés).
    // Ojo: no usar sinopsis locales corruptas (p.ej. error "QUERY LENGTH LIMIT" de MyMemory guardado en la DB).
    const localSinopsisValida =
      animeLocal?.sinopsis &&
      !/QUERY LENGTH/i.test(animeLocal.sinopsis) &&
      !/[Written by MAL Rewrite]/i.test(animeLocal.sinopsis)
        ? animeLocal.sinopsis
        : null
    if ((datos as any).traducido === false && localSinopsisValida) {
      datos.sinopsis = localSinopsisValida
    }

    // Actualizamos siempre para guardar la traduccin y limpieza
    const animeModel = await this.animeRepo.upsert(datos)

    // Usar la calificacion de la BD (actualizada por MAL) en lugar de la de Kitsu/Jikan en vivo
    // para que sea coherente con el ranking global
    let calificacionPromedio = animeModel.calificacionPromedio
    if (animeLocal?.calificacionPromedio && Number(animeLocal.calificacionPromedio) > 0) {
      calificacionPromedio = Number(animeLocal.calificacionPromedio)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } else if ((datos as any).calificacionPromedio) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      calificacionPromedio = (datos as any).calificacionPromedio
    }

    const [resenas, viendo, porVer, favoritos] = await Promise.all([
      this.resenaRepo.findByAnime(animeModel.id, 1, 10),
      this.listaRepo.countByAnimeAndState(animeModel.id, 'Viendo'),
      this.listaRepo.countByAnimeAndState(animeModel.id, 'Por ver'),
      this.listaRepo.countByAnimeAndState(animeModel.id, 'Me gusta'),
    ])

    const anime: AnimeDetalleDTO = {
      id: animeModel.id,
      titulo: animeModel.titulo,
      sinopsis: animeModel.sinopsis,
      imagenUrl: animeModel.imagenUrl,
      tipo: animeModel.tipo,
      estado: (animeModel as any).estado || null,
      episodios: animeModel.episodios,
      calificacionPromedio,
      popularidad: (animeModel as any).popularidad || null,
      fechaEstreno: (animeModel as any).fechaEstreno || null,
      externalId: animeModel.externalId,
      generos: generos || [],
      resenas,
      stats: { viendo, porVer, favoritos },
    }

    const result = { anime, personajes }
    this.cache.set(cacheKey, result)
    return result
  }
}
