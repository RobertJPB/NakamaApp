import { prisma } from '../database/prisma/client'
import {
  IAnimeRepository,
  AnimeFilters,
  RankingItem,
} from '../../domain/repositories/IAnimeRepository'
import { Anime } from '../../domain/entities/Anime'
import { Prisma, Anime as PrismaAnime } from '@prisma/client'
import { AnimeMapper } from '../mappers/AnimeMapper'
import { env } from '../../config/env'

export class PrismaAnimeRepository implements IAnimeRepository {
  async findById(id: string): Promise<Anime | null> {
    const raw = await prisma.anime.findUnique({ where: { id } })
    return raw ? AnimeMapper.toDomain(raw) : null
  }

  async findByExternalId(externalId: string): Promise<Anime | null> {
    const raw = await prisma.anime.findUnique({ where: { externalId } })
    return raw ? AnimeMapper.toDomain(raw) : null
  }

  async findMany(filters: AnimeFilters, page: number, limit: number): Promise<Anime[]> {
    const skip = (page - 1) * limit
    const where: Prisma.AnimeWhereInput = {}

    if (filters.busqueda) {
      where.OR = [
        { titulo: { contains: filters.busqueda, mode: 'insensitive' } },
        { tituloRomaji: { contains: filters.busqueda, mode: 'insensitive' } },
      ]
    }
    if (filters.temporada) where.temporada = filters.temporada
    if (filters.anio) where.anio = filters.anio
    if (filters.tipo) where.tipo = filters.tipo
    if (filters.genero) {
      where.generos = {
        some: { genero: { nombre: { contains: filters.genero, mode: 'insensitive' } } },
      }
    }
    if (filters.demografia) {
      where.demografias = {
        some: { demografia: { nombre: { contains: filters.demografia, mode: 'insensitive' } } },
      }
    }

    const rows = await prisma.anime.findMany({
      where,
      skip,
      take: limit,
      orderBy: { calificacionPromedio: 'desc' },
    })
    return rows.map(AnimeMapper.toDomain)
  }

  async upsert(data: Partial<Anime>): Promise<Anime> {
    // Verificar si ya existe con score guardado
    const existing = await prisma.anime.findUnique({
      where: { externalId: data.externalId! },
      select: { calificacionPromedio: true },
    })
    const hasExistingScore = existing && Number(existing.calificacionPromedio) > 0

    const payload = {
      titulo: data.titulo!,
      tituloJapones: data.tituloJapones,
      tituloRomaji: data.tituloRomaji,
      imagenUrl: data.imagenUrl,
      bannerUrl: data.bannerUrl,
      sinopsis: data.sinopsis,
      estadoEmision: data.estadoEmision,
      episodios: data.episodios,
      duracionMin: data.duracionMin,
      temporada: data.temporada,
      anio: data.anio,
      tipo: data.tipo,
      estudio: data.estudio,
      autor: data.autor,
      demografia: data.demografia,
      // Solo actualizar la calificacion si NO hay una existente ya guardada (para no pisarla con datos de Kitsu)
      ...(hasExistingScore ? {} : { calificacionPromedio: data.calificacionPromedio }),
    }
    const raw = await prisma.anime.upsert({
      where: { externalId: data.externalId! },
      create: {
        externalId: data.externalId!,
        ...payload,
        calificacionPromedio: data.calificacionPromedio,
      },
      update: payload,
    })
    return AnimeMapper.toDomain(raw)
  }

  async getRanking(limit: number): Promise<Anime[]> {
    const rows = await prisma.anime.findMany({
      orderBy: [{ calificacionPromedio: 'desc' }, { totalResenas: 'desc' }],
      take: limit,
    })
    return rows.map(AnimeMapper.toDomain)
  }

  async getRankingTemporada(): Promise<Anime[]> {
    const rows = await prisma.anime.findMany({
      where: { estadoEmision: 'RELEASING' },
      orderBy: { calificacionPromedio: 'desc' },
      take: 50,
    })
    return rows.map(AnimeMapper.toDomain)
  }
  async getRankingMasVistos(limit: number): Promise<RankingItem[]> {
    type ListaGroupRow = { animeId: string; _count: { animeId: number } }
    const rows = await prisma.listaUsuario.groupBy({
      by: ['animeId'],
      where: { estados: { has: 'Viendo' } },
      _count: { animeId: true },
      orderBy: { _count: { animeId: 'desc' } },
      take: limit,
    })
    const animeIds = rows.map((r: ListaGroupRow) => r.animeId)
    const animes = await prisma.anime.findMany({ where: { id: { in: animeIds } } })
    const animeMap = new Map<string, PrismaAnime>(animes.map((a) => [a.id, a]))
    return rows
      .map((r: ListaGroupRow) => ({
        anime: AnimeMapper.toDomain(animeMap.get(r.animeId)!),
        count: r._count.animeId,
      }))
      .filter((r) => r.anime)
  }

  async getRankingMasGustados(limit: number): Promise<RankingItem[]> {
    type ListaGroupRow = { animeId: string; _count: { animeId: number } }
    const rows = await prisma.listaUsuario.groupBy({
      by: ['animeId'],
      where: { estados: { has: 'Me gusta' } },
      _count: { animeId: true },
      orderBy: { _count: { animeId: 'desc' } },
      take: limit,
    })
    const animeIds = rows.map((r: ListaGroupRow) => r.animeId)
    const animes = await prisma.anime.findMany({ where: { id: { in: animeIds } } })
    const animeMap = new Map<string, PrismaAnime>(animes.map((a) => [a.id, a]))
    return rows
      .map((r: ListaGroupRow) => ({
        anime: AnimeMapper.toDomain(animeMap.get(r.animeId)!),
        count: r._count.animeId,
      }))
      .filter((r) => r.anime)
  }

  private ratingsCache = new Map<string, number>()
  private ratingsCacheExpiresAt = 0

  async enriquecerConCalificaciones(items: Array<{ externalId: string }>): Promise<void> {
    if (!items || items.length === 0) return
    const ids = items.map((a) => a.externalId).filter((id): id is string => Boolean(id))
    if (ids.length === 0) return

    if (env.DISABLE_CACHE) {
      this.ratingsCache.clear()
    } else if (Date.now() > this.ratingsCacheExpiresAt) {
      this.ratingsCache.clear()
      this.ratingsCacheExpiresAt = Date.now() + 30000 // 30s TTL
    }

    const missingIds = env.DISABLE_CACHE ? ids : ids.filter((id) => !this.ratingsCache.has(id))
    if (missingIds.length > 0) {
      const dbAnimes = await prisma.anime.findMany({ where: { externalId: { in: missingIds } } })
      dbAnimes.forEach((a) => {
        if (a.calificacionPromedio !== null && a.calificacionPromedio !== undefined) {
          this.ratingsCache.set(a.externalId, Number(a.calificacionPromedio))
        }
      })
      // También registrar los no encontrados para no re-consultar
      if (!env.DISABLE_CACHE) {
        missingIds.forEach((id) => {
          if (!this.ratingsCache.has(id)) {
            this.ratingsCache.set(id, 0)
          }
        })
      }
    }

    items.forEach((a) => {
      const score = this.ratingsCache.get(a.externalId)
      if (score !== undefined && score > 0) {
        Object.assign(a, { calificacionPromedio: score })
      }
    })
  }

  async limpiarSinopsisTodas(): Promise<string[]> {
    const animes = await prisma.anime.findMany({ select: { externalId: true } })
    await prisma.anime.updateMany({ data: { sinopsis: null } })
    return animes.map((a) => a.externalId).filter((id): id is string => Boolean(id))
  }

  async upsertFromJikan(
    externalId: string,
    data: Partial<Anime>
  ): Promise<{ operacion: 'agregado' | 'actualizado' }> {
    const existente = await prisma.anime.findUnique({
      where: { externalId },
    })

    if (existente) {
      await prisma.anime.update({
        where: { externalId },
        data: {
          estadoEmision: data.estadoEmision,
          episodios: data.episodios,
          ...(!existente.imagenUrl && data.imagenUrl ? { imagenUrl: data.imagenUrl } : {}),
          ...(!existente.sinopsis && data.sinopsis ? { sinopsis: data.sinopsis } : {}),
        },
      })
      return { operacion: 'actualizado' }
    } else {
      await prisma.anime.create({
        data: {
          externalId,
          titulo: data.titulo || '',
          tituloJapones: data.tituloJapones || '',
          imagenUrl: data.imagenUrl || null,
          sinopsis: data.sinopsis || null,
          estadoEmision: data.estadoEmision || 'Currently Airing',
          episodios: data.episodios || null,
          duracionMin: data.duracionMin || null,
          temporada: data.temporada || null,
          anio: data.anio || null,
          tipo: data.tipo || 'TV',
          estudio: data.estudio || null,
          calificacionPromedio: 0,
          totalResenas: 0,
          totalEnListas: 0,
        },
      })
      return { operacion: 'agregado' }
    }
  }
}
