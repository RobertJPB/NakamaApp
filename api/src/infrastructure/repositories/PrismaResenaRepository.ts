import { prisma } from '../database/prisma/client'
import { IResenaRepository } from '../../domain/repositories/IResenaRepository'
import { Resena } from '../../domain/entities/Resena'
import { SocketServer } from '../websocket/SocketServer'

export class PrismaResenaRepository implements IResenaRepository {
  private mapear(raw: any): Resena {
    return {
      id: raw.id,
      usuarioId: raw.usuarioId,
      animeId: raw.animeId,
      calificacion: raw.calificacion,
      contenido: raw.contenido ?? undefined,
      contieneSpoiler: raw.contieneSpoiler,
      esPublica: raw.esPublica,
      totalLikes: raw.totalLikes,
      fechaVisto: raw.fechaVisto ?? undefined,
      etiquetas: raw.etiquetas ?? [],
      creadoEn: raw.creadoEn,
      editadoEn: raw.editadoEn ?? undefined,
      usuario: raw.usuario,
      anime: raw.anime,
    }
  }

  async findById(id: string): Promise<Resena | null> {
    const raw = await prisma.resena.findUnique({ where: { id } })
    return raw ? this.mapear(raw) : null
  }

  async findByUsuarioYAnime(usuarioId: string, animeId: string): Promise<Resena | null> {
    const raw = await prisma.resena.findUnique({
      where: { usuarioId_animeId: { usuarioId, animeId } },
    })
    return raw ? this.mapear(raw) : null
  }

  async findByAnime(animeId: string, page: number, limit: number): Promise<Resena[]> {
    const rows = await prisma.resena.findMany({
      where: { animeId, esPublica: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { creadoEn: 'desc' },
      include: {
        usuario: {
          select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true, logroDestacado: true },
        },
        anime: { select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true, logroDestacado: true },
        },
        anime: { select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true, logroDestacado: true },
        },
        comunidad: { select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true, logroDestacado: true },
        },
      },
    })
  }

  async buscar(q: string): Promise<any[]> {
    if (q.length < 2) return []
    return prisma.resena.findMany({
      where: {
        esPublica: true,
        OR: [
          { contenido: { contains: q, mode: 'insensitive' } },
          { anime: { titulo: { contains: q, mode: 'insensitive' } } },
        ],
      },
      orderBy: { creadoEn: 'desc' },
      take: 50,
      include: {
        anime: { select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true, logroDestacado: true },
        },
      },
    })
  }

  async findByAnimePaginado(
    animeId: string,
    page: number,
    limit: number,
    viewerId?: string
  ): Promise<{ animeId: string; page: number; limit: number; resenas: any[] }> {
    const resenas = await prisma.resena.findMany({
      where: { animeId, esPublica: true },
      orderBy: { creadoEn: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        anime: { select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true, logroDestacado: true },
        },
        reacciones: viewerId ? { where: { usuarioId: viewerId } } : { take: 0 },
        comentarios: {
          include: {
            usuario: { select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true, logroDestacado: true },
        },
        reacciones: viewerId ? { where: { usuarioId: viewerId } } : { take: 0 },
        comentarios: {
          include: {
            usuario: { select: { id: true, nombreDisplay: true, username: true, avatarUrl: true } },
          },
          orderBy: { creadoEn: 'asc' },
        },
      },
    })
    const enriquecidas = resenas.map((r: any) => ({
      ...r,
      hasLiked: r.reacciones.length > 0,
    }))
    return { usuarioId, resenas: enriquecidas }
  }
}
