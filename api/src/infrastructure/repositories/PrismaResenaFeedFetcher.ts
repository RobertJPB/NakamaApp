import { prisma } from '../database/prisma/client'

export class PrismaResenaFeedFetcher {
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

    const [resenas, publicaciones] = await Promise.all([
      prisma.resena.findMany({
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
              usuario: {
                select: { id: true, nombreDisplay: true, username: true, avatarUrl: true },
              },
              reacciones: { where: { usuarioId }, select: { usuarioId: true } },
            },
            orderBy: { creadoEn: 'asc' },
          },
        },
      }),

      prisma.publicacion.findMany({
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
              reacciones: { where: { usuarioId }, select: { usuarioId: true } },
            },
            orderBy: { creadoEn: 'asc' },
          },
        },
      }),
    ])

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
      comentarios: r.comentarios?.map(({ reacciones, ...c }) => ({
        ...c,
        hasLiked: reacciones.length > 0,
        creadoEn: c.creadoEn.toISOString(),
        usuario: { ...c.usuario, avatarUrl: c.usuario.avatarUrl ?? undefined },
      })),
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
        p.opciones?.map(
          (opt: { id: string; texto: string; votos: number; votosUsuarios: unknown[] }) => ({
            id: opt.id,
            texto: opt.texto,
            votos: opt.votos,
            hasVoted: opt.votosUsuarios.length > 0,
          })
        ) || [],
      creadoEn: p.creadoEn.toISOString(),
      timestamp: p.creadoEn.getTime(),
      totalLikes: p.totalLikes,
      totalComentarios: p.totalComentarios,
      hasLiked: p.reacciones.length > 0,
      hasMoreComments: p.totalComentarios > 3,
      comentarios: p.comentarios.map(({ reacciones, ...c }) => ({ ...c, hasLiked: reacciones.length > 0 })),
    }))

    const feed = [...mappedResenas, ...mappedPublicaciones]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit)
      .map(({ timestamp: _timestamp, ...rest }) => rest)

    return feed
  }
}
