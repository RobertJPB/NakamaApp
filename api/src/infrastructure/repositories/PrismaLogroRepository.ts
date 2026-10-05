import { PrismaClient } from '@prisma/client'
import { ILogroRepository } from '../../domain/repositories/ILogroRepository'

export class PrismaLogroRepository implements ILogroRepository {
  constructor(private prisma: PrismaClient) {}

  async obtenerLogrosUsuario(usuarioId: string): Promise<import('../../domain/repositories/ILogroRepository').LogroDTO[]> {
    const todosLosLogros = await this.prisma.logro.findMany({
      orderBy: { creadoEn: 'asc' },
    })

    const logrosUsuario = await this.prisma.usuarioLogro.findMany({
      where: { usuarioId },
    })

    const obtenidosIds = new Set(logrosUsuario.map((ul) => ul.logroId))

    return todosLosLogros.map((logro) => ({
      id: logro.id,
      nombre: logro.nombre,
      condicion: logro.condicion || '',
      descripcion: logro.descripcion,
      imagenUrl: logro.imagenUrl,
      creadoEn: logro.creadoEn,
      desbloqueado: obtenidosIds.has(logro.id),
      obtenidoEn: logrosUsuario.find((ul) => ul.logroId === logro.id)?.obtenidoEn || null,
    }))
  }

  async obtenerLogrosAsignados(usuarioId: string): Promise<import('../../domain/entities/UsuarioLogros').LogroAsignadoProps[]> {
    const logrosUsuario = await this.prisma.usuarioLogro.findMany({
      where: { usuarioId },
    })

    return logrosUsuario.map(ul => ({
      id: ul.logroId, 
      logroId: ul.logroId,
      usuarioId: ul.usuarioId,
      desbloqueadoEn: ul.obtenidoEn,
    }))
  }

  async obtenerTodosLosLogros(): Promise<import('../../domain/entities/UsuarioLogros').LogroDefinicionProps[]> {
    const todos = await this.prisma.logro.findMany()
    return todos.map(l => ({
      id: l.id,
      nombre: l.nombre,
      condicion: l.condicion || '',
    }))
  }

  async otorgarLogro(usuarioId: string, logroId: string): Promise<void> {
    const existe = await this.prisma.usuarioLogro.findUnique({
      where: { usuarioId_logroId: { usuarioId, logroId } },
    })
    if (!existe) {
      await this.prisma.usuarioLogro.create({ data: { usuarioId, logroId } })
    }
  }

  obtenerMetricasUsuario(usuarioId: string): import('../../domain/entities/UsuarioLogros').IMetricasUsuario {
    return {
      totalAnimes: async () => this.prisma.listaUsuario.count({ where: { usuarioId } }),
      totalCompletados: async () => this.prisma.listaUsuario.count({ where: { usuarioId, estados: { has: 'Completado' } } }),
      totalAbandonados: async () => this.prisma.listaUsuario.count({ where: { usuarioId, estados: { has: 'Abandonado' } } }),
      totalViendo: async () => this.prisma.listaUsuario.count({ where: { usuarioId, estados: { has: 'Viendo' } } }),
      totalPeliculas: async () => this.prisma.listaUsuario.count({ where: { usuarioId, anime: { tipo: 'Movie' } } }),
      totalMangas: async () => this.prisma.listaUsuarioManga.count({ where: { usuarioId } }),
      totalResenas: async () => this.prisma.resena.count({ where: { usuarioId } }),
      totalResenasBajas: async () => this.prisma.resena.count({ where: { usuarioId, calificacion: { lt: 4 } } }),
      totalResenasAltas: async () => this.prisma.resena.count({ where: { usuarioId, calificacion: 10 } }),
      totalSeguidores: async () => this.prisma.seguidor.count({ where: { seguidoId: usuarioId } }),
      totalComunidades: async () => this.prisma.miembro.count({ where: { usuarioId } }),
      totalGenerosDistintos: async () => {
        const animeIds = await this.prisma.listaUsuario.findMany({ where: { usuarioId }, select: { animeId: true } })
        if (animeIds.length === 0) return 0
        const generos = await this.prisma.animeGenero.findMany({
          where: { animeId: { in: animeIds.map((a) => a.animeId) } },
          select: { generoId: true },
          distinct: ['generoId'],
        })
        return generos.length
      },
      completadosUltimaSemana: async () => {
        const sieteDiasAtras = new Date()
        sieteDiasAtras.setDate(sieteDiasAtras.getDate() - 7)
        return this.prisma.listaUsuario.count({
          where: { usuarioId, estados: { has: 'Completado' }, actualizadoEn: { gte: sieteDiasAtras } },
        })
      }
    }
  }

  async obtenerLogroPorCondicion(condicion: string): Promise<import('../../domain/entities/UsuarioLogros').LogroDefinicionProps | null> {
    const l = await this.prisma.logro.findFirst({ where: { condicion } })
    if (!l) return null
    return {
      id: l.id,
      nombre: l.nombre,
      condicion: l.condicion || '',
    }
  }
}
