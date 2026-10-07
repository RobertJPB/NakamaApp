import { prisma } from '../database/prisma/client'
import { IResenaRepository } from '../../domain/repositories/IResenaRepository'
import { Resena, ResenaFeedDTO, ResenaCardDTO } from '../../domain/entities/Resena'
import { ResenaMapper } from '../mappers/ResenaMapper'
import { SocketServer } from '../websocket/SocketServer'

export class PrismaResenaRepository implements IResenaRepository {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private mapear(raw: any): ResenaCardDTO {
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
      usuario: raw.usuario ? {
        ...raw.usuario,
        avatarUrl: raw.usuario.avatarUrl ?? undefined,
        marcoUrl: raw.usuario.marcoUrl ?? undefined,
      } : undefined,
      anime: raw.anime ? {
        ...raw.anime,
        imagenUrl: raw.anime.imagenUrl ?? undefined,
      } : undefined,
      hasLiked: raw.hasLiked ?? false,
      totalComentarios: raw.totalComentarios ?? 0,
    }
  }

  async findById(id: string): Promise<Resena | null> {
    const raw = await prisma.resena.findUnique({ where: { id } })
    return raw ? ResenaMapper.toDTO(raw) : null
  }

  async findByUsuarioYAnime(usuarioId: string, animeId: string): Promise<Resena | null> {
    const raw = await prisma.resena.findUnique({
      where: { usuarioId_animeId: { usuarioId, animeId } },
    })
    return raw ? ResenaMapper.toDTO(raw) : null
  }

  async findByAnime(animeId: string, page: number, limit: number): Promise<ResenaFeedDTO[]> {
    const rows = await prisma.resena.findMany({
      where: { animeId, esPublica: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { creadoEn: 'desc' },
      include: {
        usuario: {
          select: {
            username: true,
            nombreDisplay: true,
            avatarUrl: true,
            marcoUrl: true,
            logroDestacado: true,
          },
        },
        anime: { select: { titulo: true, externalId: true, imagenUrl: true } },
        reacciones: { take: 0 },
        comentarios: {
          include: {
            usuario: {
              select: {
                id: true,
                nombreDisplay: true,
                username: true,
                avatarUrl: true,
                logroDestacado: true,
              },
            },
          },
          orderBy: { creadoEn: 'asc' },
        },
      },
    })
    return rows.map((r) => ({
      ...ResenaMapper.toDTO(r),
      hasLiked: false,
      totalComentarios: r.totalComentarios,
      comentarios: r.comentarios?.map((c) => ({ ...c, creadoEn: c.creadoEn.toISOString(), usuario: { ...c.usuario, avatarUrl: c.usuario.avatarUrl ?? undefined } })),
    }))
  }

  async findByUsuario(usuarioId: string, page: number, limit: number): Promise<Resena[]> {
    const rows = await prisma.resena.findMany({
      where: { usuarioId },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { creadoEn: 'desc' },
    })
    return rows.map(ResenaMapper.toDTO)
  }

  async upsert(data: Partial<Resena>): Promise<Resena> {
    const payload = {
      calificacion: data.calificacion!,
      contenido: data.contenido,
      contieneSpoiler: data.contieneSpoiler ?? false,
      esPublica: data.esPublica ?? true,
      fechaVisto: data.fechaVisto,
      etiquetas: data.etiquetas ?? [],
      editadoEn: data.editadoEn,
    }
    const raw = await prisma.resena.upsert({
      where: { usuarioId_animeId: { usuarioId: data.usuarioId!, animeId: data.animeId! } },
      create: { usuarioId: data.usuarioId!, animeId: data.animeId!, ...payload },
      update: payload,
    })
    return ResenaMapper.toDTO(raw)
  }

  async delete(id: string, usuarioId: string): Promise<void> {
    await prisma.resena.deleteMany({ where: { id, usuarioId } })
  }

  async toggleLike(usuarioId: string, resenaId: string) {
    try {
      const [_, resena] = await prisma.$transaction([
        prisma.reaccionResena.create({ data: { usuarioId, resenaId } }),
        prisma.resena.update({
          where: { id: resenaId },
          data: { totalLikes: { increment: 1 } },
        }),
      ])

      if (resena.usuarioId !== usuarioId) {
        const noti = await prisma.notificacion.create({
          data: {
            usuarioId: resena.usuarioId,
            tipo: 'like_resena',
            actorId: usuarioId,
            referenciaId: resena.id,
            mensaje: 'Le dio me gusta a tu reseña.',
          },
          include: { actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } } },
        })
        try {
          SocketServer.getInstance().emitToUser(resena.usuarioId, 'nueva_notificacion', noti)
        } catch {
          /* ignorar */
        }
      }
      return { accion: 'liked' as const }
    } catch (e: unknown) {
      if ((e as Record<string, unknown>)?.code === 'P2002') {
        try {
          await prisma.$transaction([
            prisma.reaccionResena.delete({
              where: { usuarioId_resenaId: { usuarioId, resenaId } },
            }),
            prisma.resena.update({
              where: { id: resenaId },
              data: { totalLikes: { decrement: 1 } },
            }),
          ])
          return { accion: 'unliked' as const }
        } catch (err: unknown) {
          if ((err as Record<string, unknown>)?.code === 'P2025') return { accion: 'unliked' as const }
          throw err
        }
      }
      throw e
    }
  }

  // Cache en memoria para evitar fan-out en cada lectura
  private feedNetworkCache = new Map<
    string,
    { ids: string[]; comunidadIds: string[]; expiresAt: number }
  >()

  private async getFeedNetwork(
    usuarioId: string
  ): Promise<{ ids: string[]; comunidadIds: string[] }> {
    const cached = this.feedNetworkCache.get(usuarioId)
    if (cached && Date.now() < cached.expiresAt)
      return { ids: cached.ids, comunidadIds: cached.comunidadIds }

    const [seguidos, misMembresias] = await Promise.all([
      prisma.seguidor.findMany({ where: { seguidorId: usuarioId }, select: { seguidoId: true } }),
      prisma.miembro.findMany({ where: { usuarioId }, select: { comunidadId: true } }),
    ])

    const comunidadIds = misMembresias.map((m: { comunidadId: string }) => m.comunidadId)

    let miembrosComunidad: { usuarioId: string }[] = []
    if (comunidadIds.length > 0) {
      miembrosComunidad = await prisma.miembro.findMany({
        where: { comunidadId: { in: comunidadIds } },
        select: { usuarioId: true },
      })
    }

    const usuariosIds = [
      usuarioId,
      ...seguidos.map((s: { seguidoId: string }) => s.seguidoId),
      ...miembrosComunidad.map((m: { usuarioId: string }) => m.usuarioId),
    ]

    const uniqueIds = Array.from(new Set(usuariosIds))
    this.feedNetworkCache.set(usuarioId, {
      ids: uniqueIds,
      comunidadIds,
      expiresAt: Date.now() + 1000 * 60 * 5,
    }) // 5 min cache
    return { ids: uniqueIds, comunidadIds }
  }

  async findFeedByUsuario(
    usuarioId: string,
    cursor: string | null,
    limit: number,
    blockedIds: string[] = []
  ): Promise<Record<string, unknown>[]> {
    const { ids: uniqueIds, comunidadIds } = await this.getFeedNetwork(usuarioId)

    const cursorWhere: Record<string, unknown> = {}
    if (cursor) {
      const fecha = new Date(cursor)
      if (!isNaN(fecha.getTime())) cursorWhere.creadoEn = { lt: fecha }
    }

    const resenas = await prisma.resena.findMany({
      where: {
        usuarioId: { in: uniqueIds, notIn: blockedIds },
        esPublica: true,
        ...cursorWhere,
      },
      take: limit,
      orderBy: { creadoEn: 'desc' },
      include: {
        usuario: {
          select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true },
        },
        anime: { select: { titulo: true, externalId: true, imagenUrl: true } },
        reacciones: { where: { usuarioId } },
        comentarios: {
          where: { padreId: null },
          take: 3,
          include: {
            usuario: { select: { id: true, nombreDisplay: true, username: true, avatarUrl: true } },
          },
          orderBy: { creadoEn: 'asc' },
        },
      },
    })

    const publicaciones = await prisma.publicacion.findMany({
      where: {
        usuarioId: { notIn: blockedIds },
        OR: [
          // Posts personales (sin comunidad) de usuarios seguidos o del propio usuario
          { comunidadId: null, usuarioId: { in: uniqueIds }, soloAmigos: false },
          // Posts de comunidades a las que el usuario está unido
          ...(comunidadIds.length > 0 ? [{ comunidadId: { in: comunidadIds } }] : []),
        ],
        ...cursorWhere,
      },
      take: limit,
      orderBy: { creadoEn: 'desc' },
      include: {
        usuario: {
          select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true },
        },
        comunidad: { select: { id: true, nombre: true, imagenUrl: true } },
        opciones: { include: { votosUsuarios: { where: { usuarioId } } } },
        reacciones: { where: { usuarioId } },
        resena: {
          include: { anime: { select: { titulo: true, externalId: true, imagenUrl: true } } },
        },
        resenaPersonaje: {
          include: {
            anime: { select: { titulo: true, externalId: true } },
            personaje: { select: { nombre: true, imagenUrl: true } },
          },
        },
        comentarios: {
          where: { padreId: null },
          take: 3,
          include: {
            usuario: {
              select: {
                id: true,
                nombreDisplay: true,
                username: true,
                avatarUrl: true,
                logroDestacado: true,
              },
            },
          },
          orderBy: { creadoEn: 'asc' },
        },
      },
    })

    const mappedResenas = resenas.map((r) => ({
      id: r.id,
      tipo: 'resena',
      actorUsername: r.usuario.username,
      actorNombre: r.usuario.nombreDisplay,
      actorAvatar: r.usuario.avatarUrl,
      actorMarco: r.usuario.marcoUrl,
      animeTitulo: r.anime.titulo,
      externalId: r.anime.externalId,
      animeImagen: r.anime.imagenUrl,
      calificacion: r.calificacion,
      contenido: r.contenido,
      etiquetas: r.etiquetas,
      fechaVisto: r.fechaVisto ? r.fechaVisto.toISOString() : null,
      creadoEn: r.creadoEn.toISOString(),
      timestamp: r.creadoEn.getTime(),
      totalLikes: r.totalLikes,
      totalComentarios: r.totalComentarios,
      hasLiked: r.reacciones.length > 0,
      hasMoreComments: r.totalComentarios > 3,
      comentarios: r.comentarios?.map((c) => ({ ...c, creadoEn: c.creadoEn.toISOString(), usuario: { ...c.usuario, avatarUrl: c.usuario.avatarUrl ?? undefined } })),
    }))

    const mappedPublicaciones = publicaciones.map((p) => ({
      id: p.id,
      tipo: p.tipo, // 'texto' | 'encuesta' | 'resena'
      actorUsername: p.usuario.username,
      actorNombre: p.usuario.nombreDisplay,
      actorAvatar: p.usuario.avatarUrl,
      actorMarco: p.usuario.marcoUrl,
      comunidadId: p.comunidadId,
      comunidadNombre: p.comunidad?.nombre,
      comunidadImagen: p.comunidad?.imagenUrl,
      titulo: p.titulo,
      contenido: p.contenido,
      imagenUrl: p.imagenUrl,
      resena: p.resena
        ? {
            id: p.resena.id,
            animeTitulo: p.resena.anime.titulo,
            externalId: p.resena.anime.externalId,
            animeImagen: p.resena.anime.imagenUrl,
            calificacion: p.resena.calificacion,
          }
        : null,
      resenaPersonaje: p.resenaPersonaje
        ? {
            id: p.resenaPersonaje.id,
            personajeNombre: p.resenaPersonaje.personaje.nombre,
            personajeImagen: p.resenaPersonaje.personaje.imagenUrl,
            animeTitulo: p.resenaPersonaje.anime.titulo,
            externalId: p.resenaPersonaje.anime.externalId,
            calificacion: p.resenaPersonaje.calificacion,
            contenido: p.resenaPersonaje.contenido,
            contieneSpoiler: p.resenaPersonaje.contieneSpoiler,
          }
        : null,
      opciones:
        p.opciones?.map((opt: { id: string, texto: string, votos: number, votosUsuarios: unknown[] }) => ({
          id: opt.id,
          texto: opt.texto,
          votos: opt.votos,
          hasVoted: opt.votosUsuarios.length > 0,
        })) || [],
      creadoEn: p.creadoEn.toISOString(),
      timestamp: p.creadoEn.getTime(),
      totalLikes: p.totalLikes,
      totalComentarios: p.totalComentarios,
      hasLiked: p.reacciones.length > 0,
      hasMoreComments: p.totalComentarios > 3,
      comentarios: p.comentarios,
    }))

    const feed = [...mappedResenas, ...mappedPublicaciones]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit)
      .map(({ timestamp: _timestamp, ...rest }) => rest)

    return feed
  }

  async findRecientes(limit: number): Promise<ResenaFeedDTO[]> {
    const rows = await prisma.resena.findMany({
      where: {
        esPublica: true,
        usuario: { username: { not: 'materesadls' } },
      },
      orderBy: { creadoEn: 'desc' },
      take: limit,
      include: {
        anime: { select: { titulo: true, externalId: true, imagenUrl: true } },
        usuario: {
          select: {
            username: true,
            nombreDisplay: true,
            avatarUrl: true,
            marcoUrl: true,
            logroDestacado: true,
          },
        },
      },
    })
    return rows.map((r) => ({
      ...ResenaMapper.toDTO(r),
      hasLiked: false,
      totalComentarios: r.totalComentarios || 0,
    }))
  }

  async buscar(q: string): Promise<ResenaFeedDTO[]> {
    if (q.length < 2) return []
    const rows = await prisma.resena.findMany({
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
        anime: { select: { titulo: true, externalId: true, imagenUrl: true } },
        usuario: {
          select: {
            username: true,
            nombreDisplay: true,
            avatarUrl: true,
            marcoUrl: true,
            logroDestacado: true,
          },
        },
      },
    })
    return rows.map((r) => ({
      ...ResenaMapper.toDTO(r),
      hasLiked: false,
      totalComentarios: r.totalComentarios || 0,
    }))
  }

  async findByAnimePaginado(
    animeId: string,
    page: number,
    limit: number,
    viewerId?: string
  ): Promise<{ animeId: string; page: number; limit: number; resenas: ResenaFeedDTO[] }> {
    const resenas = await prisma.resena.findMany({
      where: { animeId, esPublica: true },
      orderBy: { creadoEn: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        anime: { select: { titulo: true, externalId: true, imagenUrl: true } },
        usuario: {
          select: { username: true, nombreDisplay: true, avatarUrl: true, marcoUrl: true },
        },
        reacciones: viewerId ? { where: { usuarioId: viewerId } } : { take: 0 },
        comentarios: {
          include: {
            usuario: {
              select: {
                id: true,
                nombreDisplay: true,
                username: true,
                avatarUrl: true,
                logroDestacado: true,
              },
            },
          },
          orderBy: { creadoEn: 'asc' },
        },
      },
    })
    const enriquecidas = resenas.map(
      (r) =>
        ({
          ...r,
          hasLiked: r.reacciones.length > 0,
        }) as unknown as ResenaFeedDTO
    )
    return { animeId, page, limit, resenas: enriquecidas }
  }

  async findByUsuarioPublicas(
    usuarioId: string,
    viewerId?: string
  ): Promise<{ usuarioId: string; resenas: ResenaFeedDTO[] }> {
    // El dueño del perfil ve todas sus reseñas (públicas + privadas)
    // Cualquier otro solo ve las públicas
    const esElPropioUsuario = viewerId === usuarioId
    const wherePublica = esElPropioUsuario ? {} : { esPublica: true }

    const resenas = await prisma.resena.findMany({
      where: { usuarioId, ...wherePublica },
      orderBy: { creadoEn: 'desc' },
      include: {
        anime: { select: { titulo: true, externalId: true, imagenUrl: true } },
        usuario: {
          select: {
            username: true,
            nombreDisplay: true,
            avatarUrl: true,
            marcoUrl: true,
            logroDestacado: true,
          },
        },
        reacciones: viewerId ? { where: { usuarioId: viewerId } } : { take: 0 },
        comentarios: {
          include: {
            usuario: {
              select: {
                id: true,
                nombreDisplay: true,
                username: true,
                avatarUrl: true,
                logroDestacado: true,
              },
            },
          },
          orderBy: { creadoEn: 'asc' },
        },
      },
    })
    const enriquecidas = resenas.map(
      (r) =>
        ({
          ...r,
          hasLiked: r.reacciones.length > 0,
        }) as unknown as ResenaFeedDTO
    )
    return { usuarioId, resenas: enriquecidas }
  }
}
