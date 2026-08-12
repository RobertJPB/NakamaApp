import { PrismaClient } from '@prisma/client'
import { IEstadisticasRepository, EstadisticasUsuario } from '../../domain/repositories/IEstadisticasRepository'

export class PrismaEstadisticasRepository implements IEstadisticasRepository {
  constructor(private prisma: PrismaClient) {}

  async obtenerPorUsuarioYAnio(usuarioId: string, anio?: number): Promise<EstadisticasUsuario> {
    // Definir los filtros de fecha si se pasa un año
    let fechaInicio: Date | undefined;
    let fechaFin: Date | undefined;
    
    if (anio) {
      fechaInicio = new Date(`${anio}-01-01T00:00:00.000Z`);
      fechaFin = new Date(`${anio}-12-31T23:59:59.999Z`);
    }

    const whereResena = {
      usuarioId,
      ...(anio ? { creadoEn: { gte: fechaInicio, lte: fechaFin } } : {})
    };

    const whereLista = {
      usuarioId,
      estados: { has: 'Completado' },
      ...(anio ? { actualizadoEn: { gte: fechaInicio, lte: fechaFin } } : {})
    };

    // 1. Total Animes Vistos (Contar los marcados como Completado en ese año)
    const totalVistos = await this.prisma.listaUsuario.count({
      where: whereLista
    });

    // 2. Géneros favoritos
    // Para los géneros, buscaremos los animes que tiene en la lista como Completados
    const listas = await this.prisma.listaUsuario.findMany({
      where: whereLista,
      select: { animeId: true }
    });

    const animeIds = listas.map(l => l.animeId);

    // Si no hay animes completados este año, quizás podamos usar las reseñas creadas
    if (animeIds.length === 0) {
      const resenasParaGeneros = await this.prisma.resena.findMany({
        where: whereResena,
        select: { animeId: true }
      });
      animeIds.push(...resenasParaGeneros.map(r => r.animeId));
    }

    let generosFavoritos: Array<{nombre: string, count: number}> = [];
    if (animeIds.length > 0) {
      const animesConGeneros = await this.prisma.anime.findMany({
        where: { id: { in: animeIds } },
        include: { generos: { include: { genero: true } } }
      });

      const conteoGeneros: Record<string, number> = {};
      for (const anime of animesConGeneros) {
        for (const ag of anime.generos) {
          conteoGeneros[ag.genero.nombre] = (conteoGeneros[ag.genero.nombre] || 0) + 1;
        }
      }

      generosFavoritos = Object.entries(conteoGeneros)
        .map(([nombre, count]) => ({ nombre, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);
    }

    // 3. Mejores puntuados y peores puntuados (basado en Reseñas)
    const mejoresPuntuados = await this.prisma.resena.findMany({
      where: whereResena,
      orderBy: { calificacion: 'desc' },
      take: 5,
      include: { anime: { select: { id: true, titulo: true, imagenUrl: true } } }
    });

    const peoresPuntuados = await this.prisma.resena.findMany({
      where: whereResena,
      orderBy: { calificacion: 'asc' },
      take: 5,
      include: { anime: { select: { id: true, titulo: true, imagenUrl: true } } }
    });

    // 4. Nota Media
    const avgData = await this.prisma.resena.aggregate({
      where: whereResena,
      _avg: { calificacion: true }
    });

    const notaMedia = avgData._avg.calificacion || 0;

    return {
      totalVistos,
      generosFavoritos,
      notaMedia: Number(notaMedia.toFixed(1)),
      mejoresPuntuados,
      peoresPuntuados
    };
  }
}
