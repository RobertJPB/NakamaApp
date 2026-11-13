import { Anime } from '../../../domain/entities/Anime'

export function limpiarSinopsis(raw?: string): string | undefined {
  if (!raw) return undefined
  return (
    raw
      .replace(/\[Written by MAL Rewrite\]/gi, '')
      .replace(/\[Escrito por MAL Rewrite\]/gi, '')
      .replace(/\uFFFD/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim() || undefined
  )
}

import { KitsuResource } from '../../../application/types/KitsuTypes'

interface KitsuAttributes {
  titles?: { en?: string; en_jp?: string; en_us?: string; ja_jp?: string }
  canonicalTitle?: string
  posterImage?: { original?: string; large?: string }
  coverImage?: { original?: string; large?: string }
  synopsis?: string
  description?: string
  status?: string
  episodeCount?: number
  episodeLength?: number
  startDate?: string
  showType?: string
  averageRating?: string
  youtubeVideoId?: string
  nsfw?: boolean
  mangaType?: string
  chapterCount?: number
  volumeCount?: number
}

export function mapKitsuToAnime(kitsuData: KitsuResource): Partial<Anime> {
  const attrs = (kitsuData.attributes || {}) as KitsuAttributes

  return {
    // Utilizaremos externalId ya que kitsu devuelve strings como IDs
    externalId: kitsuData.id,
    titulo:
      attrs.titles?.en ||
      attrs.titles?.en_jp ||
      attrs.titles?.en_us ||
      attrs.canonicalTitle ||
      'Sin título',
    tituloJapones: attrs.titles?.ja_jp || undefined,
    tituloRomaji: attrs.titles?.en_jp || undefined,
    imagenUrl: attrs.posterImage?.large || attrs.posterImage?.original || undefined,
    bannerUrl: attrs.coverImage?.original || attrs.coverImage?.large || undefined,
    sinopsis: limpiarSinopsis(attrs.synopsis || attrs.description),
    estadoEmision:
      attrs.status === 'finished'
        ? 'Terminado'
        : attrs.status === 'current'
          ? 'En Emisión'
          : attrs.status === 'tba'
            ? 'TBA'
            : attrs.status === 'unreleased' || attrs.status === 'upcoming'
              ? 'Próximamente'
              : attrs.status || undefined,
    episodios: attrs.episodeCount || undefined,
    duracionMin: attrs.episodeLength || undefined,
    anio: attrs.startDate ? new Date(attrs.startDate).getFullYear() : undefined,
    ...(attrs.startDate ? { fechaEstreno: new Date(attrs.startDate) } : {}),
    tipo: attrs.showType || undefined,
    calificacionPromedio: attrs.averageRating
      ? parseFloat((parseFloat(attrs.averageRating) / 10).toFixed(1))
      : 0,
  }
}

export function mapKitsuToManga(
  kitsuData: KitsuResource
): Partial<import('../../../domain/entities/Anime').Anime> & Record<string, unknown> {
  const attrs = (kitsuData.attributes || {}) as KitsuAttributes

  return {
    externalId: kitsuData.id,
    titulo:
      attrs.titles?.en ||
      attrs.titles?.en_jp ||
      attrs.titles?.en_us ||
      attrs.canonicalTitle ||
      'Sin título',
    tituloJapones: attrs.titles?.ja_jp || undefined,
    tituloRomaji: attrs.titles?.en_jp || undefined,
    imagenUrl: attrs.posterImage?.large || attrs.posterImage?.original || undefined,
    bannerUrl: attrs.coverImage?.original || attrs.coverImage?.large || undefined,
    sinopsis: limpiarSinopsis(attrs.synopsis || attrs.description),
    estadoPublicacion:
      attrs.status === 'finished'
        ? 'Terminado'
        : attrs.status === 'current'
          ? 'En Publicación'
          : attrs.status === 'tba'
            ? 'TBA'
            : attrs.status === 'unreleased' || attrs.status === 'upcoming'
              ? 'Próximamente'
              : attrs.status || undefined,
    capitulos: attrs.chapterCount || undefined,
    tomos: attrs.volumeCount || undefined,
    anio: attrs.startDate ? new Date(attrs.startDate).getFullYear() : undefined,
    tipo: attrs.mangaType || undefined,
    calificacionPromedio: attrs.averageRating
      ? parseFloat((parseFloat(attrs.averageRating) / 10).toFixed(1))
      : 0,
  }
}
