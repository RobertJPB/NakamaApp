import { Resena as PrismaResena, Usuario, Anime } from '@prisma/client'
import { ResenaCardDTO } from '../../domain/entities/Resena'

// Los avatares subidos son data URI de decenas de KB: en listados se sustituyen por la ruta que
// sirve la imagen, con una versión derivada del contenido para que la caché se renueve al cambiarlo
function avatarParaListado(username: string | null | undefined, avatarUrl: string | null | undefined) {
  if (!avatarUrl) return undefined
  if (avatarUrl.length <= 2048) return avatarUrl
  if (!username || !avatarUrl.startsWith('data:')) return undefined
  const version = `${avatarUrl.length.toString(36)}${avatarUrl.slice(-8).replace(/[^a-z0-9]/gi, '')}`
  return `/api/usuarios/${encodeURIComponent(username)}/avatar?v=${version}`
}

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
            avatarUrl: avatarParaListado(raw.usuario.username, raw.usuario.avatarUrl),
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
