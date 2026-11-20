import { prisma, getPrismaClient } from '../database/prisma/client'
import {
  IUsuarioRepository,
  ExportarDatosResult,
  UsuarioPerfilRaw,
  SeguidorRaw,
  UsuarioSugerido,
  UsuarioBloqueadoResumen,
  ActividadPublicacionItem,
  ActividadResenaItem,
} from '../../domain/repositories/IUsuarioRepository'
import { Usuario } from '../../domain/entities/Usuario'
import { DomainError } from '../../domain/errors/DomainError'

import { Usuario as PrismaUsuario } from '@prisma/client'

export class PrismaUsuarioRepository implements IUsuarioRepository {
  constructor() {}
  private get db() {
    return getPrismaClient()
  }
  private mapear(raw: PrismaUsuario & Record<string, unknown>): Usuario {
    const r = raw
    return {
      id: r.id,
      email: r.email,
      username: r.username,
      nombreDisplay: r.nombreDisplay,
      avatarUrl: r.avatarUrl ?? undefined,
      bannerUrl: r.bannerUrl ?? undefined,
      marcoUrl: r.marcoUrl ?? undefined,
      marcoPerfil: r.marcoPerfil ?? undefined,
      bio: r.bio ?? undefined,
      sitioWeb: r.sitioWeb ?? undefined,
      perfilPrivado: r.perfilPrivado,
      resenasPublicas: r.resenasPublicas,
      listasPublicas: r.listasPublicas,
      creadoEn: r.creadoEn,
      actualizadoEn: r.actualizadoEn,
      ultimoAcceso: r.ultimoAcceso ?? undefined,
      logroDestacadoId: r.logroDestacadoId ?? undefined,
      logroDestacado: (r.logroDestacado as Usuario['logroDestacado']) ?? undefined,
      role: (r.rol ?? 'USER') as 'USER' | 'MOD' | 'ADMIN',
      esPremium: r.esPremium ?? false,
      plusExpiresAt: r.premiumHasta ?? undefined,
      nameStyleConfig: (r.configuracionNombre as Usuario['nameStyleConfig']) ?? undefined,
      terminosVersion: r.terminosVersion ?? undefined,
      terminosAceptadosEn: r.terminosAceptadosEn ?? undefined,
      edadConfirmada: r.edadConfirmada,
    }
  }

  async findById(id: string): Promise<Usuario | null> {
    const raw = await prisma.usuario.findUnique({ where: { id } })
    return raw ? this.mapear(raw) : null
  }

  async findByUsername(username: string): Promise<Usuario | null> {
    const raw = await prisma.usuario.findUnique({ where: { username } })
    return raw ? this.mapear(raw) : null
  }

  async findByStripeCustomerId(customerId: string): Promise<Usuario | null> {
    const suscripcion = await prisma.suscripcion.findFirst({
      where: { externalCustomerId: customerId },
      include: { usuario: true },
    })
    return suscripcion?.usuario ? this.mapear(suscripcion.usuario) : null
  }

  async create(data: Partial<Usuario>): Promise<Usuario> {
    const raw = await prisma.usuario.create({
      data: {
        id: data.id!,
        email: data.email!,
        username: data.username!,
        nombreDisplay: data.nombreDisplay!,
      },
    })
    return this.mapear(raw)
  }

  async update(id: string, data: Partial<Usuario>): Promise<Usuario> {
    const raw = await this.db.usuario.update({
      where: { id },
      data: {
        username: data.username,
        nombreDisplay: data.nombreDisplay,
        bio: data.bio,
        sitioWeb: data.sitioWeb,
        avatarUrl: data.avatarUrl,
        bannerUrl: data.bannerUrl,
        marcoUrl: data.marcoUrl,
        marcoPerfil: data.marcoPerfil,
        perfilPrivado: data.perfilPrivado,
        resenasPublicas: data.resenasPublicas,
        listasPublicas: data.listasPublicas,
        logroDestacadoId: (data as Record<string, unknown>).logroDestacadoId as string | undefined,
        esPremium: data.esPremium,
        premiumHasta: data.plusExpiresAt,
      },
    })
    return this.mapear(raw)
  }

  async delete(id: string): Promise<void> {
    await prisma.usuario.delete({ where: { id } })
  }

  async aceptarTerminos(userId: string, version: string, fecha: Date): Promise<Usuario> {
    const raw = await this.db.usuario.update({
      where: { id: userId },
      data: {
        terminosVersion: version,
        terminosAceptadosEn: fecha,
        edadConfirmada: true,
      },
    })
    return this.mapear(raw)
  }

  async exportarDatos(userId: string): Promise<ExportarDatosResult> {
    const [
      resenas,
      biblioteca,
      colecciones,
      publicaciones,
      comentarios,
      seguidores,
      siguiendo,
      comunidades,
      tierLists,
      logros,
      notificaciones,
    ] = await Promise.all([
      prisma.resena.findMany({
        where: { usuarioId: userId },
        take: 1000,
        select: {
          id: true,
          calificacion: true,
          contenido: true,
          contieneSpoiler: true,
          esPublica: true,
          fechaVisto: true,
          creadoEn: true,
          anime: { select: { titulo: true, externalId: true } },
        },
        orderBy: { creadoEn: 'desc' },
      }),
      prisma.listaUsuario.findMany({
        where: { usuarioId: userId },
        take: 1000,
        select: {
          estados: true,
          episodiosVistos: true,
          esFavorito: true,
          notasPrivadas: true,
          actualizadoEn: true,
          anime: { select: { titulo: true, externalId: true } },
        },
        orderBy: { actualizadoEn: 'desc' },
      }),
      prisma.coleccion.findMany({
        where: { usuarioId: userId },
        take: 500,
        select: {
          titulo: true,
          descripcion: true,
          esPublica: true,
          creadoEn: true,
          animes: {
            select: { anime: { select: { titulo: true, externalId: true } } },
          },
        },
        orderBy: { creadoEn: 'desc' },
      }),
      prisma.publicacion.findMany({
        where: { usuarioId: userId },
        take: 1000,
        select: {
          id: true,
          tipo: true,
          titulo: true,
          contenido: true,
          creadoEn: true,
        },
        orderBy: { creadoEn: 'desc' },
      }),
      prisma.comentario.findMany({
        where: { usuarioId: userId },
        take: 1000,
        select: {
          id: true,
          contenido: true,
          creadoEn: true,
        },
        orderBy: { creadoEn: 'desc' },
      }),
      prisma.seguidor.findMany({
        where: { seguidoId: userId, estado: 'aceptado' },
        take: 1000,
        select: {
          creadoEn: true,
          seguidor: { select: { username: true, nombreDisplay: true } },
        },
      }),
      prisma.seguidor.findMany({
        where: { seguidorId: userId, estado: 'aceptado' },
        take: 1000,
        select: {
          creadoEn: true,
          seguido: { select: { username: true, nombreDisplay: true } },
        },
      }),
      prisma.miembro.findMany({
        where: { usuarioId: userId },
        take: 500,
        select: {
          rol: true,
          unidoEn: true,
          comunidad: { select: { nombre: true } },
        },
      }),
      prisma.plantillaTierList.findMany({
        where: { usuarioId: userId },
        take: 200,
        select: {
          id: true,
          nombre: true,
          datos: true,
          creadoEn: true,
        },
      }),
      prisma.usuarioLogro.findMany({
        where: { usuarioId: userId },
        take: 500,
        select: {
          obtenidoEn: true,
          logro: { select: { nombre: true, descripcion: true } },
        },
      }),
      prisma.notificacion.findMany({
        where: { usuarioId: userId },
        take: 500,
        select: {
          id: true,
          tipo: true,
          mensaje: true,
          leida: true,
          creadoEn: true,
        },
        orderBy: { creadoEn: 'desc' },
      }),
    ])

    return {
      resenas,
      biblioteca,
      colecciones,
      publicaciones,
      comentarios,
      seguidores,
      siguiendo,
      comunidades,
      tierLists,
      logros,
      notificaciones,
    }
  }

  async getSeguidores(usuarioId: string): Promise<Usuario[]> {
    const rows = await prisma.seguidor.findMany({
      where: { seguidoId: usuarioId, estado: 'aceptado' },
      include: { seguidor: true },
    })
    return rows.map((r) => this.mapear(r.seguidor))
  }

  async getSiguiendo(usuarioId: string): Promise<Usuario[]> {
    const rows = await prisma.seguidor.findMany({
      where: { seguidorId: usuarioId, estado: 'aceptado' },
      include: { seguido: true },
    })
    return rows.map((r) => this.mapear(r.seguido))
  }

  async toggleSeguir(seguidorId: string, seguidoId: string) {
    const existente = await prisma.seguidor.findUnique({
      where: { seguidorId_seguidoId: { seguidorId, seguidoId } },
    })

    if (existente) {
      await prisma.seguidor.delete({
        where: { seguidorId_seguidoId: { seguidorId, seguidoId } },
      })
      return { accion: 'dejado' as const }
    }

    const objetivo = await prisma.usuario.findUnique({ where: { id: seguidoId } })
    const estado = objetivo?.perfilPrivado ? 'pendiente' : 'aceptado'

    await prisma.seguidor.create({
      data: { seguidorId, seguidoId, estado },
    })

    return { accion: estado === 'pendiente' ? ('pendiente' as const) : ('seguido' as const) }
  }

  async findByIdRaw(id: string): Promise<UsuarioPerfilRaw | null> {
    const raw = await prisma.usuario.findUnique({
      where: { id },
      include: { logroDestacado: true },
    })
    return raw as UsuarioPerfilRaw | null
  }

  async findPerfilPorUsername(username: string): Promise<UsuarioPerfilRaw | null> {
    const raw = await prisma.usuario.findUnique({
      where: { username },
      include: {
        logroDestacado: true,
        _count: {
          select: {
            seguidores: true,
            siguiendo: true,
            lista: true,
            resenas: true,
          },
        },
      },
    })
    return raw as UsuarioPerfilRaw | null
  }

  async obtenerEstadoSeguimiento(
    seguidorId: string,
    seguidoId: string
  ): Promise<string | undefined> {
    const relacion = await prisma.seguidor.findUnique({
      where: {
        seguidorId_seguidoId: {
          seguidorId,
          seguidoId,
        },
      },
    })
    return relacion?.estado
  }

  async findSeguidores(id: string): Promise<SeguidorRaw[]> {
    const raw = await prisma.seguidor.findMany({
      where: { seguidoId: id },
      include: {
        seguidor: {
          select: { id: true, username: true, nombreDisplay: true, avatarUrl: true, bio: true },
        },
      },
    })
    return raw as SeguidorRaw[]
  }

  async findSiguiendo(id: string): Promise<SeguidorRaw[]> {
    const raw = await prisma.seguidor.findMany({
      where: { seguidorId: id },
      include: {
        seguido: {
          select: { id: true, username: true, nombreDisplay: true, avatarUrl: true, bio: true },
        },
      },
    })
    return raw as SeguidorRaw[]
  }

  async buscarUsuarios(q: string): Promise<Partial<Usuario>[]> {
    const raw = await prisma.usuario.findMany({
      where: {
        OR: [
          { username: { contains: q, mode: 'insensitive' } },
          { nombreDisplay: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 5,
      select: {
        id: true,
        username: true,
        nombreDisplay: true,
        avatarUrl: true,
        marcoUrl: true,
        _count: { select: { seguidores: true } },
      },
      orderBy: { creadoEn: 'desc' },
    })
    return raw as Partial<Usuario>[]
  }

  async findSeguidoIds(seguidorId: string): Promise<string[]> {
    const siguiendo = await prisma.seguidor.findMany({
      where: { seguidorId },
      select: { seguidoId: true },
    })
    return siguiendo.map((s: { seguidoId: string }) => s.seguidoId)
  }

  async findSugeridos(excludedIds: string[], take: number): Promise<UsuarioSugerido[]> {
    const raw = await prisma.usuario.findMany({
      where: { id: { notIn: excludedIds } },
      take,
      select: {
        id: true,
        username: true,
        nombreDisplay: true,
        avatarUrl: true,
        marcoUrl: true,
        bio: true,
      },
      orderBy: {
        creadoEn: 'desc',
      },
    })
    return raw as UsuarioSugerido[]
  }

  async findActividad(
    usuarioId: string,
    viewerId: string | undefined,
    cursor: string | null,
    limit: number
  ): Promise<{ publicaciones: ActividadPublicacionItem[]; resenas: ActividadResenaItem[] }> {
    const cursorWhere: Record<string, unknown> = {}
    if (cursor) {
      const fecha = new Date(cursor)
      if (!isNaN(fecha.getTime())) cursorWhere.creadoEn = { lt: fecha }
    }

    const publicaciones = await prisma.publicacion.findMany({
      where: {
        OR: [{ usuarioId }, { reacciones: { some: { usuarioId } } }],
        ...cursorWhere,
      },
      take: limit,
      orderBy: { creadoEn: 'desc' },
      include: {
        usuario: {
          select: {
            id: true,
            username: true,
            nombreDisplay: true,
            avatarUrl: true,
            marcoUrl: true,
          },
        },
        comunidad: { select: { nombre: true, imagenUrl: true } },
        resena: {
          include: {
            anime: { select: { id: true, titulo: true, externalId: true, imagenUrl: true } },
          },
        },
        resenaPersonaje: {
          include: {
            anime: { select: { titulo: true, externalId: true } },
            personaje: { select: { nombre: true, imagenUrl: true } },
          },
        },
        opciones: {
          include: { votosUsuarios: true },
        },
        reacciones: viewerId ? { where: { usuarioId: viewerId } } : false,
        comentarios: {
          where: { padreId: null },
          take: 3,
          include: {
            usuario: {
              select: {
                id: true,
                username: true,
                nombreDisplay: true,
                avatarUrl: true,
                marcoUrl: true,
              },
            },
          },
          orderBy: { creadoEn: 'asc' },
        },
      },
    })

    const resenas = await prisma.resena.findMany({
      where: {
        OR: [{ usuarioId }, { reacciones: { some: { usuarioId } } }],
        ...cursorWhere,
      },
      take: limit,
      orderBy: { creadoEn: 'desc' },
      include: {
        usuario: {
          select: {
            id: true,
            username: true,
            nombreDisplay: true,
            avatarUrl: true,
            marcoUrl: true,
          },
        },
        anime: { select: { titulo: true, externalId: true, imagenUrl: true } },
        reacciones: viewerId ? { where: { usuarioId: viewerId } } : false,
        comentarios: {
          where: { padreId: null },
          take: 3,
          include: {
            usuario: {
              select: {
                id: true,
                username: true,
                nombreDisplay: true,
                avatarUrl: true,
                marcoUrl: true,
              },
            },
          },
          orderBy: { creadoEn: 'asc' },
        },
      },
    })

    return {
      publicaciones: publicaciones.map((p) => ({
        id: p.id,
        tipo: p.tipo,
        usuarioId: p.usuarioId,
        usuario: p.usuario,
        comunidadId: p.comunidadId,
        comunidad: p.comunidad,
        titulo: p.titulo,
        contenido: p.contenido,
        imagenUrl: p.imagenUrl,
        seccion: 'seccion' in p ? (p.seccion as string | null) : undefined,
        resena: p.resena,
        resenaPersonaje: p.resenaPersonaje,
        opciones: p.opciones,
        creadoEn: p.creadoEn,
        totalLikes: p.totalLikes,
        totalComentarios: p.totalComentarios,
        reacciones: 'reacciones' in p && Array.isArray(p.reacciones) ? p.reacciones : undefined,
        comentarios: p.comentarios,
      })),
      resenas: resenas.map((r) => ({
        id: r.id,
        usuarioId: r.usuarioId,
        usuario: r.usuario,
        anime: r.anime,
        calificacion: r.calificacion,
        contenido: r.contenido,
        etiquetas: r.etiquetas,
        fechaVisto: r.fechaVisto,
        creadoEn: r.creadoEn,
        totalLikes: r.totalLikes,
        totalComentarios: r.totalComentarios,
        reacciones: 'reacciones' in r && Array.isArray(r.reacciones) ? r.reacciones : undefined,
        comentarios: r.comentarios,
      })),
    }
  }

  async upsertDispositivo(
    usuarioId: string,
    fcmToken: string,
    plataforma?: string,
    modelo?: string
  ): Promise<unknown> {
    return prisma.dispositivo.upsert({
      where: { fcmToken },
      update: {
        usuarioId,
        plataforma,
        modelo,
        ultimoAcceso: new Date(),
      },
      create: {
        fcmToken,
        usuarioId,
        plataforma,
        modelo,
      },
    })
  }

  async bloquearUsuario(bloqueadorId: string, bloqueadoId: string): Promise<void> {
    const bloqueador = await prisma.usuario.findUnique({ where: { id: bloqueadorId } })
    const bloqueado = await prisma.usuario.findUnique({ where: { id: bloqueadoId } })

    if (!bloqueador || !bloqueado) {
      throw new DomainError('Usuario no encontrado', 404)
    }

    await prisma.seguidor.deleteMany({
      where: {
        OR: [
          { seguidorId: bloqueadorId, seguidoId: bloqueadoId },
          { seguidorId: bloqueadoId, seguidoId: bloqueadorId },
        ],
      },
    })

    await prisma.usuarioBloqueo.upsert({
      where: {
        bloqueadorId_bloqueadoId: {
          bloqueadorId,
          bloqueadoId,
        },
      },
      update: {},
      create: {
        bloqueadorId,
        bloqueadoId,
      },
    })
  }

  async desbloquearUsuario(bloqueadorId: string, bloqueadoId: string): Promise<void> {
    await prisma.usuarioBloqueo.deleteMany({
      where: {
        bloqueadorId,
        bloqueadoId,
      },
    })
  }

  async getBloqueados(usuarioId: string): Promise<string[]> {
    const bloqueos = await prisma.usuarioBloqueo.findMany({
      where: {
        OR: [{ bloqueadorId: usuarioId }, { bloqueadoId: usuarioId }],
      },
      select: {
        bloqueadorId: true,
        bloqueadoId: true,
      },
    })

    const blockedIds = new Set<string>()
    for (const b of bloqueos) {
      if (b.bloqueadorId !== usuarioId) blockedIds.add(b.bloqueadorId)
      if (b.bloqueadoId !== usuarioId) blockedIds.add(b.bloqueadoId)
    }

    return Array.from(blockedIds)
  }

  async listarBloqueados(usuarioId: string): Promise<UsuarioBloqueadoResumen[]> {
    const bloqueos = await prisma.usuarioBloqueo.findMany({
      where: { bloqueadorId: usuarioId },
      orderBy: { creadoEn: 'desc' },
      select: {
        bloqueado: {
          select: { id: true, username: true, nombreDisplay: true, avatarUrl: true },
        },
      },
    })
    return bloqueos.map((b) => ({
      id: b.bloqueado.id,
      username: b.bloqueado.username,
      nombreDisplay: b.bloqueado.nombreDisplay,
      avatarUrl: b.bloqueado.avatarUrl ?? undefined,
    }))
  }
}
