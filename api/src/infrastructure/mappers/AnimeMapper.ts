import { Anime as PrismaAnime } from '@prisma/client'
import { Anime } from '../../domain/entities/Anime'

export class AnimeMapper {
  static toDomain(raw: PrismaAnime): Anime {
    return {
      id: raw.id,
      externalId: raw.externalId || '',
      titulo: raw.titulo,
      tituloJapones: raw.tituloJapones ?? undefined,
      tituloRomaji: raw.tituloRomaji ?? undefined,
      imagenUrl: raw.imagenUrl ?? undefined,
      bannerUrl: raw.bannerUrl ?? undefined,
      sinopsis: raw.sinopsis ?? undefined,
      estadoEmision: raw.estadoEmision ?? undefined,
      episodios: raw.episodios ?? undefined,
      duracionMin: raw.duracionMin ?? undefined,
      temporada: raw.temporada ?? undefined,
      anio: raw.anio ?? undefined,
      tipo: raw.tipo ?? undefined,
      estudio: raw.estudio ?? undefined,
      calificacionPromedio: Number(raw.calificacionPromedio),
      totalResenas: raw.totalResenas,
      totalEnListas: raw.totalEnListas,
      autor: raw.autor ?? undefined,
      demografia: raw.demografia ?? undefined,
      streamingLinks: raw.streamingLinks ?? undefined,
      merchandisingTags: Array.isArray(raw.merchandisingTags)
        ? (raw.merchandisingTags as string[])
        : [],
      creadoEn: raw.creadoEn,
      actualizadoEn: raw.actualizadoEn,
    }
  }
}
