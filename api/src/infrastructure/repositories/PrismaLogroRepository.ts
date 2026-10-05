import { PrismaClient } from '@prisma/client'
import { ILogroRepository } from '../../domain/repositories/ILogroRepository'
import { Logro } from '@prisma/client'

export class PrismaLogroRepository implements ILogroRepository {
  constructor(private prisma: PrismaClient) {}

  async obtenerLogrosUsuario(usuarioId: string): Promise<Logro[]> {
    const todosLosLogros = await this.prisma.logro.findMany({
      orderBy: { creadoEn: 'asc' },
    })

    const logrosUsuario = await this.prisma.usuarioLogro.findMany({
      where: { usuarioId },
    })

    const obtenidosIds = new Set(logrosUsuario.map((ul) => ul.logroId))

    return todosLosLogros.map((logro) => ({
      ...logro,
      desbloqueado: obtenidosIds.has(logro.id),
      obtenidoEn: logrosUsuario.find((ul) => ul.logroId === logro.id)?.obtenidoEn || null,
    }))
  }

  async obtenerTodosLosLogros(): Promise<Logro[]> {
    return this.prisma.logro.findMany()
  }

  async otorgarLogro(usuarioId: string, logroId: string): Promise<void> {
    const existe = await this.prisma.usuarioLogro.findUnique({
      where: { usuarioId_logroId: { usuarioId, logroId } },
    })
    if (!existe) {
      await this.prisma.usuarioLogro.create({ data: { usuarioId, logroId } })
    }
  }

  async verificarCondicionLogro(usuarioId: string, condicion: string): Promise<boolean> {
    switch (condicion) {
      case 'CUENTA_CREADA':
        return true // Se otorga al crear o verificar

      case 'PRIMER_ANIME': {
        const a = await this.prisma.listaUsuario.count({ where: { usuarioId } })
        return a >= 1
      }
      case 'ANIMES_50': {
        const a = await this.prisma.listaUsuario.count({ where: { usuarioId } })
        return a >= 50
      }
      case 'COMPLETADOS_20': {
        const a = await this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Completado' } },
        })
        return a >= 20
      }
      case 'COMPLETADOS_100': {
        const a = await this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Completado' } },
        })
        return a >= 100
      }
      case 'DROPPED_5': {
        const a = await this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Abandonado' } }, // O 'Dropped' dependiendo del schema
        })
        return a >= 5
      }
      case 'VIENDO_MENOS_5': {
        // Logro curioso: tener menos de 5 viendo. Solo se evalúa si tiene animes.
        const a = await this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Viendo' } },
        })
        const total = await this.prisma.listaUsuario.count({ where: { usuarioId } })
        return total > 0 && a < 5
      }
      case 'PELICULAS_5': {
        // Requiere join con Anime o asumir algo, pero Prisma listaUsuario no tiene tipo anime directo
        // Asumo que se simplifica a tener 5 animes si no podemos hacer el join facil.
        // Mejor intentar el join si podemos:
        const a = await this.prisma.listaUsuario.count({
          where: {
            usuarioId,
            anime: { tipo: 'Movie' },
          },
        })
        return a >= 5
      }
      case 'PRIMER_MANGA': {
        const m = await this.prisma.listaUsuarioManga.count({ where: { usuarioId } })
        return m >= 1
      }

      // ── Reseñas ───────────────────────────────────────────────────
      case 'PRIMERA_RESENA': {
        const a = await this.prisma.resena.count({ where: { usuarioId } })
        return a >= 1
      }
      case 'RESENAS_10': {
        const a = await this.prisma.resena.count({ where: { usuarioId } })
        return a >= 10
      }
      case 'RESENAS_BAJAS_3': {
        const a = await this.prisma.resena.count({ where: { usuarioId, calificacion: { lt: 4 } } })
        return a >= 3
      }
      case 'RESENAS_ALTAS_3': {
        const a = await this.prisma.resena.count({ where: { usuarioId, calificacion: 10 } })
        return a >= 3
      }

      // ── Social (Seguidores) ───────────────────────────────────────
      case 'SEGUIDORES_10': {
        const count = await this.prisma.seguidor.count({ where: { seguidoId: usuarioId } })
        return count >= 10
      }
      case 'SEGUIDORES_50': {
        const count = await this.prisma.seguidor.count({ where: { seguidoId: usuarioId } })
        return count >= 50
      }
      case 'SEGUIDORES_100': {
        const count = await this.prisma.seguidor.count({ where: { seguidoId: usuarioId } })
        return count >= 100
      }

      // ── Comunidades ───────────────────────────────────────────────
      case 'PRIMERA_COMUNIDAD': {
        const c = await this.prisma.miembro.count({ where: { usuarioId } })
        return c >= 1
      }
      case 'COMUNIDADES_5': {
        const c = await this.prisma.miembro.count({ where: { usuarioId } })
        return c >= 5
      }

      // ── Especiales ────────────────────────────────────────────────
      case 'GENEROS_5': {
        const animeIds = await this.prisma.listaUsuario.findMany({
          where: { usuarioId },
          select: { animeId: true },
        })
        if (animeIds.length === 0) return false
        const generos = await this.prisma.animeGenero.findMany({
          where: { animeId: { in: animeIds.map((a) => a.animeId) } },
          select: { generoId: true },
          distinct: ['generoId'],
        })
        return generos.length >= 5
      }
      case 'COMPLETADOS_3_SEMANA': {
        // En una implementación real, calcularíamos si 3 fueron completados en la misma semana
        // Por simplicidad para este demo, chequeamos si ha modificado 3 listas en los ultimos 7 dias
        const sieteDiasAtras = new Date()
        sieteDiasAtras.setDate(sieteDiasAtras.getDate() - 7)

        const a = await this.prisma.listaUsuario.count({
          where: {
            usuarioId,
            estados: { has: 'Completado' },
            actualizadoEn: { gte: sieteDiasAtras },
          },
        })
        return a >= 3
      }
      default:
        return false
    }
  }

  async obtenerLogroPorCondicion(condicion: string): Promise<Logro | null> {
    return this.prisma.logro.findFirst({ where: { condicion } })
  }
}
