import { prisma } from '../database/prisma/client'
import { IListaRepository } from '../../domain/repositories/IListaRepository'
import { ListaItemDTO } from '../../application/dto/biblioteca/ListaItemDTO'
import { ListaMapper } from '../mappers/ListaMapper'
export class PrismaListaRepository implements IListaRepository {
  async findByUsuario(usuarioId: string, estado?: string): Promise<ListaItemDTO[]> {
    const rows = await prisma.listaUsuario.findMany({
      where: { usuarioId, ...(estado ? { estados: { has: estado } } : {}) },
      orderBy: { actualizadoEn: 'desc' },
      include: {
        anime: {
          select: {
            titulo: true,
            imagenUrl: true,
            externalId: true,
            episodios: true,
            tipo: true,
            estadoEmision: true,
            demografia: true,
            calificacionPromedio: true,
          },
        },
      },
    })
    return rows.map(ListaMapper.toDTO)
  }

  async findEntrada(usuarioId: string, animeId: string): Promise<ListaItemDTO | null> {
    const raw = await prisma.listaUsuario.findUnique({
      where: { usuarioId_animeId: { usuarioId, animeId } },
    })
    return raw ? ListaMapper.toDTO(raw) : null
  }

  async upsert(data: Partial<ListaItemDTO>): Promise<ListaItemDTO> {
    const payload = {
      episodiosVistos: data.episodiosVistos ?? 0,
      esFavorito: data.esFavorito ?? false,
      esPrivada: data.esPrivada ?? false,
      notasPrivadas: data.notasPrivadas,
    }
    const raw = await prisma.listaUsuario.upsert({
      where: { usuarioId_animeId: { usuarioId: data.usuarioId!, animeId: data.animeId! } },
      create: {
        usuarioId: data.usuarioId!,
        animeId: data.animeId!,
        estados: data.estados ?? [],
        ...payload,
      },
      update: {
        estados: data.estados,
        ...payload,
      },
    })
    return ListaMapper.toDTO(raw)
  }

  async delete(usuarioId: string, animeId: string): Promise<void> {
    await prisma.listaUsuario.deleteMany({ where: { usuarioId, animeId } })
  }

  async getStats(usuarioId: string): Promise<Record<string, number>> {
    const rows = await prisma.listaUsuario.findMany({
      where: { usuarioId },
      select: { estados: true },
    })
    const stats: Record<string, number> = {}
    rows.forEach((r: { estados: string[] }) => {
      r.estados.forEach((e: string) => {
        stats[e] = (stats[e] || 0) + 1
      })
    })
    return stats
  }

  async getParaRuleta(usuarioId: string): Promise<ListaItemDTO[]> {
    const rows = await prisma.listaUsuario.findMany({
      where: { usuarioId, estados: { has: 'pendiente' }, esPrivada: false },
      include: { anime: { select: { titulo: true, imagenUrl: true, externalId: true } } },
    })
    return rows.map(ListaMapper.toDTO)
  }

  async countByAnimeAndState(animeId: string, state: string): Promise<number> {
    return prisma.listaUsuario.count({
      where: { animeId, estados: { has: state } },
    })
  }
}
