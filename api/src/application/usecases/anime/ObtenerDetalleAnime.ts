import { IAnimeRepository } from '../../../domain/repositories/IAnimeRepository'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { IAnimeExternalService } from '../../interfaces/IAnimeExternalService'
import { DomainError } from '../../../domain/errors/DomainError'
import { ICache } from '../../../domain/cache/ICache'
import { IListaRepository } from '../../../domain/repositories/IListaRepository'
import { AnimeDetalleDTO, AnimeDetalleCompletoDTO } from '../../dto/anime/AnimeDetalleDTO'
import { sinImagenesDeRelleno } from '../../services/imagenPersonaje'

export class ObtenerDetalleAnime {
  constructor(
    private readonly animeRepo: IAnimeRepository,
    private readonly animeService: IAnimeExternalService,
    private readonly resenaRepo: IResenaRepository,
    private readonly listaRepo: IListaRepository,
    private readonly cache: ICache<string, AnimeDetalleCompletoDTO>
  ) {}

  async execute(externalId: string): Promise<AnimeDetalleCompletoDTO> {
    // Devolver desde caché si está disponible (evita upsert + 4 queries de BD)
    const cacheKey = `detalle_exec_${externalId}`
    const cached = await this.cache.get(cacheKey)
    if (cached !== undefined) {
      return { ...cached, personajes: sinImagenesDeRelleno(cached.personajes) }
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
      !animeLocal.sinopsis.includes('[Written by MAL Rewrite]')
        ? animeLocal.sinopsis
        : null
    if (datos.sinopsis && !datos.sinopsis.match(/[a-zA-Z]/) && localSinopsisValida) {
      // fallback heuristic
      datos.sinopsis = localSinopsisValida
    }

    // Solo persistir si aún no existe en base de datos local (evitar escritura en ruta GET)
    let animeModel = animeLocal
    if (!animeModel) {
      animeModel = await this.animeRepo.upsert(datos)
    }

    // Usar la calificacion de la BD (actualizada por MAL) en lugar de la de Kitsu/Jikan en vivo
    // para que sea coherente con el ranking global
    let calificacionPromedio = animeModel.calificacionPromedio
    if (animeLocal?.calificacionPromedio && Number(animeLocal.calificacionPromedio) > 0) {
      calificacionPromedio = Number(animeLocal.calificacionPromedio)
    } else if (datos.calificacionPromedio) {
      calificacionPromedio = Number(datos.calificacionPromedio)
    }

    const [resenas, viendo, porVer, favoritos] = await Promise.all([
      this.resenaRepo.findByAnime(animeModel.id, 1, 10),
      this.listaRepo.countByAnimeAndState(animeModel.id, 'Viendo'),
      this.listaRepo.countByAnimeAndState(animeModel.id, 'Por ver'),
      this.listaRepo.countByAnimeAndState(animeModel.id, 'Me gusta'),
    ])

    const fechaEstreno =
      (datos as { fechaEstreno?: Date | null })?.fechaEstreno ||
      (datos.anio ? new Date(datos.anio, 0, 1) : null)

    const anime: AnimeDetalleDTO = {
      id: animeModel.id,
      titulo: animeModel.titulo,
      tituloJapones: animeModel.tituloJapones,
      tituloRomaji: animeModel.tituloRomaji,
      sinopsis: animeModel.sinopsis,
      imagenUrl: animeModel.imagenUrl,
      bannerUrl: animeModel.bannerUrl,
      tipo: animeModel.tipo,
      estadoEmision: animeModel.estadoEmision || null,
      episodios: animeModel.episodios,
      calificacionPromedio,
      fechaEstreno,
      externalId: animeModel.externalId,
      generos: generos || [],
      resenas,
      stats: { viendo, porVer, favoritos },
    }

    const result = { anime, personajes: sinImagenesDeRelleno(personajes) }
    this.cache.set(cacheKey, result)
    return result
  }
}
