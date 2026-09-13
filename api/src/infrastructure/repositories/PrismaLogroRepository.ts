import { PrismaClient } from '@prisma/client'
import { ILogroRepository } from '../../domain/repositories/ILogroRepository'

export class PrismaLogroRepository implements ILogroRepository {
  constructor(private prisma: PrismaClient) {}

  async obtenerLogrosUsuario(usuarioId: string): Promise<any[]> {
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

  async obtenerTodosLosLogros(): Promise<any[]> {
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
      // ── Biblioteca ────────────────────────────────────────────────
      case 'PRIMERA_LISTA': {
        const a = await this.prisma.listaUsuario.count({ where: { usuarioId } })
        const m = await this.prisma.listaUsuarioManga.count({ where: { usuarioId } })
        return a + m > 0
      }
      case 'VEINTICINCO_EN_LISTA': {
        const a = await this.prisma.listaUsuario.count({ where: { usuarioId } })
        const m = await this.prisma.listaUsuarioManga.count({ where: { usuarioId } })
        return a + m >= 25
      }
      case 'CINCO_VIENDO': {
        const a = await this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Viendo' } },
        })
        return a >= 5
      }
      case 'QUINCE_PENDIENTES': {
        const a = await this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Pendiente' } },
        })
        return a >= 15
      }
      case 'DIEZ_COMPLETADOS': {
        const a = await this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Completado' } },
        })
        const m = await this.prisma.listaUsuarioManga.count({
          where: { usuarioId, estados: { has: 'Completado' } },
        })
        return a + m >= 10
      }
      case 'CINCUENTA_COMPLETADOS': {
        const a = await this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Completado' } },
        })
        const m = await this.prisma.listaUsuarioManga.count({
          where: { usuarioId, estados: { has: 'Completado' } },
        })
        return a + m >= 50
      }
      case 'CIEN_COMPLETADOS': {
        const a = await this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Completado' } },
        })
        const m = await this.prisma.listaUsuarioManga.count({
          where: { usuarioId, estados: { has: 'Completado' } },
        })
        return a + m >= 100
      }
      case 'DIEZ_MANGAS': {
        const m = await this.prisma.listaUsuarioManga.count({ where: { usuarioId } })
        return m >= 10
      }

      // ── Reseñas ───────────────────────────────────────────────────
      case 'PRIMERA_RESENA': {
        const a = await this.prisma.resena.count({ where: { usuarioId } })
        const m = await this.prisma.resenaManga.count({ where: { usuarioId } })
        return a + m >= 1
      }
      case 'CINCO_RESENAS': {
        const a = await this.prisma.resena.count({ where: { usuarioId } })
        const m = await this.prisma.resenaManga.count({ where: { usuarioId } })
        return a + m >= 5
      }
      case 'VEINTE_RESENAS': {
        const a = await this.prisma.resena.count({ where: { usuarioId } })
        const m = await this.prisma.resenaManga.count({ where: { usuarioId } })
        return a + m >= 20
      }
      case 'NOTA_DIEZ': {
        const a = await this.prisma.resena.count({ where: { usuarioId, calificacion: 10 } })
        const m = await this.prisma.resenaManga.count({ where: { usuarioId, calificacion: 10 } })
        return a + m >= 1
      }
      case 'CINCO_NOTAS_DIEZ': {
        const a = await this.prisma.resena.count({ where: { usuarioId, calificacion: 10 } })
        const m = await this.prisma.resenaManga.count({ where: { usuarioId, calificacion: 10 } })
        return a + m >= 5
      }

      // ── Social ────────────────────────────────────────────────────
      case 'CINCO_SEGUIDORES': {
        const count = await this.prisma.seguidor.count({ where: { seguidoId: usuarioId } })
        return count >= 5
      }
      case 'VEINTE_SEGUIDORES': {
        const count = await this.prisma.seguidor.count({ where: { seguidoId: usuarioId } })
        return count >= 20
      }
      case 'SIGUIENDO_DIEZ': {
        const count = await this.prisma.seguidor.count({ where: { seguidorId: usuarioId } })
        return count >= 10
      }

      // ── Especiales ────────────────────────────────────────────────
      case 'PERFIL_COMPLETO': {
        const usuario = await this.prisma.usuario.findUnique({
          where: { id: usuarioId },
          select: { avatarUrl: true, bio: true, nombreDisplay: true },
        })
        return !!(usuario?.avatarUrl && usuario?.bio && usuario?.nombreDisplay)
      }
      case 'CINCO_GENEROS': {
        // Verificar que el usuario tiene animes de al menos 5 géneros distintos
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
      case 'TREINTA_DIAS': {
        const usuario = await this.prisma.usuario.findUnique({
          where: { id: usuarioId },
          select: { creadoEn: true },
        })
        if (!usuario) return false
        const diasActivo =
          (Date.now() - new Date(usuario.creadoEn).getTime()) / (1000 * 60 * 60 * 24)
        return diasActivo >= 30
      }
      case 'PIONERO': {
        return true
      }
      default:
        return false
    }
  }

  async obtenerLogroPorCondicion(condicion: string): Promise<any | null> {
    return this.prisma.logro.findFirst({ where: { condicion } })
  }
}
