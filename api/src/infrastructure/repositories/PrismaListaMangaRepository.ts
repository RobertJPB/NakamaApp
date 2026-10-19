import { prisma } from '../database/prisma/client'
import {
  IListaMangaRepository,
  EntradaListaManga,
} from '../../domain/repositories/IListaMangaRepository'
import { ListaUsuarioManga } from '@prisma/client'

export class PrismaListaMangaRepository implements IListaMangaRepository {
  private mapear(
    raw: ListaUsuarioManga & { manga?: EntradaListaManga['manga'] }
  ): EntradaListaManga {
    return {
      id: raw.id,
      usuarioId: raw.usuarioId,
      mangaId: raw.mangaId,
      estados: raw.estados,
      capitulosLeidos: raw.capitulosLeidos,
      esFavorito: raw.esFavorito,
      esPrivada: raw.esPrivada,
      notasPrivadas: raw.notasPrivadas ?? undefined,
      actualizadoEn: raw.actualizadoEn,
      manga: raw.manga,
    }
  }

  async findByUsuario(usuarioId: string, estado?: string): Promise<EntradaListaManga[]> {
    const rows = await prisma.listaUsuarioManga.findMany({
      where: { usuarioId, ...(estado ? { estados: { has: estado } } : {}) },
      orderBy: { actualizadoEn: 'desc' },
      include: {
        manga: {
          select: {
            titulo: true,
            imagenUrl: true,
            externalId: true,
            capitulos: true,
            estadoPublicacion: true,
            calificacionPromedio: true,
          },
        },
      },
    })
    return rows.map(this.mapear)
  }

  async findEntrada(usuarioId: string, mangaId: string): Promise<EntradaListaManga | null> {
    const raw = await prisma.listaUsuarioManga.findUnique({
      where: { usuarioId_mangaId: { usuarioId, mangaId } },
    })
    return raw ? this.mapear(raw) : null
  }

  async upsert(data: Partial<EntradaListaManga>): Promise<EntradaListaManga> {
    const payload = {
      capitulosLeidos: data.capitulosLeidos ?? 0,
      esFavorito: data.esFavorito ?? false,
      esPrivada: data.esPrivada ?? false,
      notasPrivadas: data.notasPrivadas,
    }
    const raw = await prisma.listaUsuarioManga.upsert({
      where: { usuarioId_mangaId: { usuarioId: data.usuarioId!, mangaId: data.mangaId! } },
      create: {
        usuarioId: data.usuarioId!,
        mangaId: data.mangaId!,
        estados: data.estados ?? [],
        ...payload,
      },
      update: {
        estados: data.estados,
        ...payload,
      },
    })
    return this.mapear(raw)
  }

  async delete(usuarioId: string, mangaId: string): Promise<void> {
    await prisma.listaUsuarioManga.deleteMany({ where: { usuarioId, mangaId } })
  }

  async getStats(usuarioId: string): Promise<Record<string, number>> {
    const rows = await prisma.listaUsuarioManga.findMany({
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
}
