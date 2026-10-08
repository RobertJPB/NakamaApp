import { ListaUsuario, Anime } from '@prisma/client'
import { ListaItemDTO } from '../../domain/types/ListaItemDTO'

export class ListaMapper {
  static toDTO(raw: ListaUsuario & { anime?: Partial<Anime> | null }): ListaItemDTO {
    return {
      id: raw.id,
      usuarioId: raw.usuarioId,
      animeId: raw.animeId,
      estados: raw.estados,
      episodiosVistos: raw.episodiosVistos,
      esFavorito: raw.esFavorito,
      esPrivada: raw.esPrivada,
      notasPrivadas: raw.notasPrivadas ?? undefined,
      actualizadoEn: raw.actualizadoEn,
      anime: raw.anime
        ? {
            id: raw.anime.id,
            titulo: raw.anime.titulo,
            imagenUrl: raw.anime.imagenUrl || undefined,
            externalId: raw.anime.externalId,
            episodios: raw.anime.episodios ?? undefined,
            tipo: raw.anime.tipo || undefined,
            estadoEmision: raw.anime.estadoEmision || undefined,
            demografia: raw.anime.demografia || undefined,
            calificacionPromedio: raw.anime.calificacionPromedio
              ? Number(raw.anime.calificacionPromedio)
              : undefined,
          }
        : undefined,
    }
  }
}
