import { Resena as PrismaResena, Usuario, Anime } from '@prisma/client'
import { ResenaCardDTO } from '../../domain/entities/Resena'

export class ResenaMapper {
  static toDTO(
    raw: PrismaResena & {
      usuario?: (Partial<Usuario> & { logroDestacado?: unknown }) | null
      anime?: Partial<Anime> | null
      hasLiked?: boolean
      totalComentarios?: number
    }
  ): ResenaCardDTO {
    return {
      id: raw.id,
      usuarioId: raw.usuarioId,
      animeId: raw.animeId,
      calificacion: raw.calificacion,
      contenido: raw.contenido ?? undefined,
      contieneSpoiler: raw.contieneSpoiler,
      esPublica: raw.esPublica,
      totalLikes: raw.totalLikes,
      fechaVisto: raw.fechaVisto ?? undefined,
      etiquetas: Array.isArray(raw.etiquetas) ? (raw.etiquetas as string[]) : [],
      creadoEn: raw.creadoEn,
      editadoEn: raw.editadoEn ?? undefined,
      usuario: raw.usuario
        ? {
            username: raw.usuario.username || '',
            nombreDisplay: raw.usuario.nombreDisplay || '',
            avatarUrl:
              raw.usuario.avatarUrl && raw.usuario.avatarUrl.length > 2048
                ? undefined
                : (raw.usuario.avatarUrl ?? undefined),
            marcoUrl: raw.usuario.marcoUrl ?? undefined,
            logroDestacado: raw.usuario.logroDestacado ?? undefined,
          }
        : undefined,
      anime: raw.anime
        ? {
            titulo: raw.anime.titulo || '',
            externalId: raw.anime.externalId || '',
            imagenUrl: raw.anime.imagenUrl ?? undefined,
          }
        : undefined,
      hasLiked: raw.hasLiked ?? false,
      totalComentarios: raw.totalComentarios ?? 0,
    } as ResenaCardDTO
  }
}
