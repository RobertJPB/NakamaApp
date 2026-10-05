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

import { KitsuResource } from './KitsuTypes'

export function mapKitsuToAnime(kitsuData: KitsuResource): Partial<Anime> {
  const attrs = kitsuData.attributes || {}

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
    imagenUrl: attrs.posterImage?.original || attrs.posterImage?.large || undefined,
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
    tipo: attrs.showType || undefined,
    calificacionPromedio: attrs.averageRating
      ? parseFloat((parseFloat(attrs.averageRating) / 10).toFixed(1))
      : 0,
  }
}

export function mapKitsuToManga(kitsuData: KitsuResource): Record<string, unknown> {
  const attrs = kitsuData.attributes || {}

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
    imagenUrl: attrs.posterImage?.original || attrs.posterImage?.large || undefined,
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
