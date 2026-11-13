import { PrismaClient } from '@prisma/client'
import {
  IEstadisticasRepository,
  EstadisticasUsuario,
} from '../../domain/repositories/IEstadisticasRepository'

export class PrismaEstadisticasRepository implements IEstadisticasRepository {
  constructor(private prisma: PrismaClient) {}

  async obtenerPorUsuarioYAnio(usuarioId: string, periodo?: string): Promise<EstadisticasUsuario> {
    // Definir los filtros de fecha si se pasa un periodo (YYYY-MM)
    let fechaInicio: Date | undefined
    let fechaFin: Date | undefined

    if (periodo) {
      if (periodo.includes('-')) {
        // Formato YYYY-MM
        const [yearStr, monthStr] = periodo.split('-')
        const year = parseInt(yearStr, 10)
        const month = parseInt(monthStr, 10)

        fechaInicio = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0))
        fechaFin = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))
      } else {
        // Formato YYYY
        fechaInicio = new Date(`${periodo}-01-01T00:00:00.000Z`)
        fechaFin = new Date(`${periodo}-12-31T23:59:59.999Z`)
      }
    }

    const whereResena = {
      usuarioId,
      ...(periodo ? { creadoEn: { gte: fechaInicio, lte: fechaFin } } : {}),
    }

    const whereLista = {
      usuarioId,
      estados: { hasSome: ['Completado', 'Terminado', 'Completed'] },
      ...(periodo ? { actualizadoEn: { gte: fechaInicio, lte: fechaFin } } : {}),
    }

    // 1. Total Animes Vistos (Contar los marcados como Completado en ese año)
    const animesVistos = await this.prisma.listaUsuario.count({
      where: whereLista,
    })

    const animesVistosList = await this.prisma.listaUsuario.findMany({
      where: whereLista,
      orderBy: { actualizadoEn: 'desc' },
      take: 5,
      include: { anime: { select: { id: true, titulo: true, imagenUrl: true, externalId: true } } },
    })

    const totalEnLista = await this.prisma.listaUsuario.count({
      where: {
        usuarioId,
        ...(periodo ? { actualizadoEn: { gte: fechaInicio, lte: fechaFin } } : {}),
      },
    })

    const guardadosList = await this.prisma.listaUsuario.findMany({
      where: {
        usuarioId,
        ...(periodo ? { actualizadoEn: { gte: fechaInicio, lte: fechaFin } } : {}),
      },
      orderBy: { actualizadoEn: 'desc' },
      take: 5,
      include: { anime: { select: { id: true, titulo: true, imagenUrl: true, externalId: true } } },
    })

    // 2. Géneros favoritos
    // Para los géneros, buscaremos los animes que tiene en la lista
    const listas = await this.prisma.listaUsuario.findMany({
      where: {
        usuarioId,
        ...(periodo ? { actualizadoEn: { gte: fechaInicio, lte: fechaFin } } : {}),
      },
      select: { animeId: true },
    })

    const animeIds: string[] = listas.map((l: { animeId: string }) => l.animeId)

    // Si no hay animes en lista este año, quizás podamos usar las reseñas creadas
    if (animeIds.length === 0) {
      const resenasParaGeneros = await this.prisma.resena.findMany({
        where: whereResena,
        select: { animeId: true },
      })
      animeIds.push(...resenasParaGeneros.map((r: { animeId: string }) => r.animeId))
    }

    let generosTop: Array<{ genero: string; cantidad: number }> = []
    if (animeIds.length > 0) {
      const animesConGeneros = await this.prisma.anime.findMany({
        where: { id: { in: animeIds } },
        include: { generos: { include: { genero: true } } },
      })

      const conteoGeneros: Record<string, number> = {}
      for (const anime of animesConGeneros) {
        for (const ag of anime.generos) {
          conteoGeneros[ag.genero.nombre] = (conteoGeneros[ag.genero.nombre] || 0) + 1
        }
      }

      generosTop = Object.entries(conteoGeneros)
        .map(([genero, cantidad]) => ({ genero, cantidad }))
        .sort((a, b) => b.cantidad - a.cantidad)
        .slice(0, 3)
    }

    // 3. Mejores y peores puntuados: reseñas escritas en el periodo, vistas en el periodo
    //    o de animes que el usuario movió en su lista ese periodo (aunque la reseña sea de otra fecha)
    const whereValoraciones = periodo
      ? {
          usuarioId,
          OR: [
            { creadoEn: { gte: fechaInicio, lte: fechaFin } },
            { fechaVisto: { gte: fechaInicio, lte: fechaFin } },
            ...(listas.length > 0 ? [{ animeId: { in: listas.map((l: { animeId: string }) => l.animeId) } }] : []),
          ],
        }
      : { usuarioId }

    const mejoresPuntuados = await this.prisma.resena.findMany({
      where: whereValoraciones,
      orderBy: { calificacion: 'desc' },
      take: 5,
      include: { anime: { select: { id: true, titulo: true, imagenUrl: true, externalId: true } } },
    })

    const peoresPuntuados = await this.prisma.resena.findMany({
      where: whereValoraciones,
      orderBy: { calificacion: 'asc' },
      take: 5,
      include: { anime: { select: { id: true, titulo: true, imagenUrl: true, externalId: true } } },
    })

    // 4. Nota Media
    const avgData = await this.prisma.resena.aggregate({
      where: whereValoraciones,
      _avg: { calificacion: true },
    })

    const notaMedia = avgData._avg.calificacion || 0

    // 5. Último anime visto (para fallback)
    const ultimoAnimeObj = await this.prisma.listaUsuario.findFirst({
      where: {
        usuarioId,
        ...(periodo ? { actualizadoEn: { gte: fechaInicio, lte: fechaFin } } : {}),
      },
      orderBy: { actualizadoEn: 'desc' },
      include: { anime: { select: { id: true, titulo: true, imagenUrl: true, externalId: true } } },
    })

    const mapToDTO = (item: {
      anime?: { id?: string; titulo?: string; imagenUrl?: string | null; externalId?: string | null } | null
      animeId?: string
      calificacion?: number
      episodiosVistos?: number
    }): import('../../domain/repositories/IEstadisticasRepository').AnimeEstadisticaDTO => ({
      id: item.anime?.id || item.animeId || '',
      titulo: item.anime?.titulo || 'Desconocido',
      imagenUrl: item.anime?.imagenUrl,
      externalId: item.anime?.externalId ?? undefined,
      calificacion: item.calificacion,
      vecesVisto: item.episodiosVistos,
    })

    return {
      animesVistos,
      animesVistosList: animesVistosList.map(mapToDTO),
      totalEnLista,
      guardadosList: guardadosList.map(mapToDTO),
      generosTop,
      notaMedia: Number(notaMedia.toFixed(1)),
      mejoresPuntuados: mejoresPuntuados.map(mapToDTO),
      peoresPuntuados: peoresPuntuados.map(mapToDTO),
      ultimoAnime: ultimoAnimeObj ? mapToDTO(ultimoAnimeObj) : null,
    }
  }
}
