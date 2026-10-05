import { prisma } from '../database/prisma/client'
import {
  IUsuarioRepository,
  UsuarioPerfilRaw,
  SeguidorRaw,
  UsuarioSugerido,
  UsuarioBloqueadoResumen,
} from '../../domain/repositories/IUsuarioRepository'
import { Usuario } from '../../domain/entities/Usuario'
import { SocketServer } from '../websocket/SocketServer'
import { DomainError } from '../../domain/errors/DomainError'

export class PrismaUsuarioRepository implements IUsuarioRepository {
  private mapear(raw: Record<string, unknown>): Usuario {
    const r = raw as Record<string, any>;
    return {
      id: r.id,
      email: r.email,
      username: r.username,
      nombreDisplay: r.nombreDisplay,
      avatarUrl: r.avatarUrl ?? undefined,
      bannerUrl: r.bannerUrl ?? undefined,
      marcoUrl: r.marcoUrl ?? undefined,
      bio: r.bio ?? undefined,
      sitioWeb: r.sitioWeb ?? undefined,
      perfilPrivado: r.perfilPrivado,
      resenasPublicas: r.resenasPublicas,
      listasPublicas: r.listasPublicas,
      creadoEn: r.creadoEn,
      actualizadoEn: r.actualizadoEn,
      ultimoAcceso: r.ultimoAcceso ?? undefined,
      logroDestacadoId: r.logroDestacadoId ?? undefined,
      logroDestacado: r.logroDestacado ?? undefined,
      role: (r.rol ?? r.role ?? 'USER') as 'USER' | 'MOD' | 'ADMIN',
      isPlus: r.esPremium ?? r.isPlus ?? false,
      plusExpiresAt: r.premiumHasta ?? r.plusExpiresAt ?? undefined,
      nameStyleConfig: r.configuracionNombre ?? r.nameStyleConfig ?? undefined,
      stripeCustomerId: r.stripeCustomerId ?? undefined,
      stripeSubscriptionId: r.stripeSubscriptionId ?? undefined,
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
    const raw = await prisma.usuario.findFirst({ where: { stripeCustomerId: customerId } })
    return raw ? this.mapear(raw) : null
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
    const raw = await prisma.usuario.update({
      where: { id },
      data: {
        username: data.username,
        nombreDisplay: data.nombreDisplay,
        bio: data.bio,
        sitioWeb: data.sitioWeb,
        avatarUrl: data.avatarUrl,
        bannerUrl: data.bannerUrl,
        marcoUrl: data.marcoUrl,
        perfilPrivado: data.perfilPrivado,
        resenasPublicas: data.resenasPublicas,
        listasPublicas: data.listasPublicas,
        logroDestacadoId: (data as Record<string, unknown>).logroDestacadoId as string | undefined,
        esPremium: data.isPlus,
        premiumHasta: data.plusExpiresAt,
        stripeCustomerId: data.stripeCustomerId,
        stripeSubscriptionId: data.stripeSubscriptionId,
      },
    })
    return this.mapear(raw)
  }

  async delete(id: string): Promise<void> {
    await prisma.usuario.delete({ where: { id } })
  }

  async getSeguidores(usuarioId: string): Promise<Usuario[]> {
    const rows = await prisma.seguidor.findMany({
      where: { seguidoId: usuarioId, estado: 'aceptado' },
      include: { seguidor: true },
    })
    return rows.map((r: { seguidor: unknown }) => this.mapear(r.seguidor as Record<string, unknown>))
  }

  async getSiguiendo(usuarioId: string): Promise<Usuario[]> {
    const rows = await prisma.seguidor.findMany({
      where: { seguidorId: usuarioId, estado: 'aceptado' },
      include: { seguido: true },
    })
    return rows.map((r: { seguido: unknown }) => this.mapear(r.seguido as Record<string, unknown>))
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

    if (estado === 'aceptado') {
      const noti = await prisma.notificacion.create({
        data: {
          usuarioId: seguidoId,
          tipo: 'nuevo_seguidor',
          actorId: seguidorId,
          mensaje: 'Ha comenzado a seguirte',
        },
        include: { actor: { select: { username: true, nombreDisplay: true, avatarUrl: true } } },
      })
      try {
        SocketServer.getInstance().emitToUser(seguidoId, 'nueva_notificacion', noti)
      } catch {
        /* ignorar */
      }
    }

    return { accion: estado === 'pendiente' ? ('pendiente' as const) : ('seguido' as const) }
  }

  async findByIdRaw(id: string): Promise<UsuarioPerfilRaw | null> {
    return prisma.usuario.findUnique({
      where: { id },
      include: { logroDestacado: true },
    }) as unknown as Promise<UsuarioPerfilRaw | null>
  }

  async findPerfilPorUsername(username: string): Promise<UsuarioPerfilRaw | null> {
    return prisma.usuario.findUnique({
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
    }) as unknown as Promise<UsuarioPerfilRaw | null>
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
    return prisma.seguidor.findMany({
      where: { seguidoId: id },
      include: {
        seguidor: {
          select: { id: true, username: true, nombreDisplay: true, avatarUrl: true, bio: true },
        },
      },
    }) as unknown as Promise<SeguidorRaw[]>
  }

  async findSiguiendo(id: string): Promise<SeguidorRaw[]> {
    return prisma.seguidor.findMany({
      where: { seguidorId: id },
      include: {
        seguido: {
          select: { id: true, username: true, nombreDisplay: true, avatarUrl: true, bio: true },
        },
      },
    }) as unknown as Promise<SeguidorRaw[]>
  }

  async buscarUsuarios(q: string): Promise<Partial<Usuario>[]> {
    return prisma.usuario.findMany({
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
    }) as unknown as Promise<Partial<Usuario>[]>
  }

  async findSeguidoIds(seguidorId: string): Promise<string[]> {
    const siguiendo = await prisma.seguidor.findMany({
      where: { seguidorId },
      select: { seguidoId: true },
    })
    return siguiendo.map((s: { seguidoId: string }) => s.seguidoId)
  }

  async findSugeridos(excludedIds: string[], take: number): Promise<UsuarioSugerido[]> {
    return prisma.usuario.findMany({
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
    }) as unknown as Promise<UsuarioSugerido[]>
  }

  async findActividad(
    usuarioId: string,
    viewerId: string | undefined,
    cursor: string | null,
    limit: number
  ): Promise<{ publicaciones: unknown[]; resenas: unknown[] }> {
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

    return { publicaciones, resenas }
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
          { seguidorId: bloqueadoId, seguidoId: bloqueadorId }
        ]
      }
    })

    await prisma.usuarioBloqueo.upsert({
      where: {
        bloqueadorId_bloqueadoId: {
          bloqueadorId,
          bloqueadoId
        }
      },
      update: {},
      create: {
        bloqueadorId,
        bloqueadoId
      }
    })
  }

  async desbloquearUsuario(bloqueadorId: string, bloqueadoId: string): Promise<void> {
    await prisma.usuarioBloqueo.deleteMany({
      where: {
        bloqueadorId,
        bloqueadoId
      }
    })
  }

  async getBloqueados(usuarioId: string): Promise<string[]> {
    const bloqueos = await prisma.usuarioBloqueo.findMany({
      where: {
        OR: [
          { bloqueadorId: usuarioId },
          { bloqueadoId: usuarioId }
        ]
      },
      select: {
        bloqueadorId: true,
        bloqueadoId: true
      }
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
