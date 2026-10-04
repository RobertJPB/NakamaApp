import { prisma } from '../database/prisma/client'
import { IComunidadRepository } from '../../domain/repositories/IComunidadRepository'
import { Comunidad } from '../../domain/entities/Comunidad'
import { DomainError } from '../../domain/errors/DomainError'
import { asegurarSinBloqueo } from './bloqueoUtil'

export class PrismaComunidadRepository implements IComunidadRepository {
  async isBanned(usuarioId: string, comunidadId: string): Promise<boolean> {
    const b = await prisma.comunidadBaneo.findUnique({ where: { comunidadId_usuarioId: { comunidadId, usuarioId } } })
    return !!b
  }
  async crearSolicitud(usuarioId: string, comunidadId: string): Promise<void> {
    await prisma.comunidadSolicitud.upsert({
      where: { comunidadId_usuarioId: { comunidadId, usuarioId } },
      update: { estado: 'pendiente' },
      create: { comunidadId, usuarioId, estado: 'pendiente' }
    })
  }
  async agregarMiembro(usuarioId: string, comunidadId: string): Promise<void> {
    await prisma.$transaction([
      prisma.miembro.create({ data: { usuarioId, comunidadId } }),
      prisma.comunidad.update({ where: { id: comunidadId }, data: { totalMiembros: { increment: 1 } } })
    ])
  }
  async obtenerRolMiembro(usuarioId: string, comunidadId: string): Promise<{ rol: string } | null> {
    const m = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { comunidadId, usuarioId } } })
    return m ? { rol: m.rol } : null
  }
  async eliminarMiembro(usuarioId: string, comunidadId: string): Promise<void> {
    await prisma.$transaction([
      prisma.miembro.delete({ where: { usuarioId_comunidadId: { comunidadId, usuarioId } } }),
      prisma.comunidad.update({ where: { id: comunidadId }, data: { totalMiembros: { decrement: 1 } } })
    ])
  }
  async banearUsuario(usuarioId: string, comunidadId: string): Promise<void> {
    await prisma.comunidadBaneo.create({ data: { comunidadId, usuarioId } })
  }
  async actualizarRol(usuarioId: string, comunidadId: string, rol: string): Promise<void> {
    const r = rol as any;
    await prisma.miembro.update({ where: { usuarioId_comunidadId: { comunidadId, usuarioId } }, data: { rol: r } })
  }

  private mapear(raw: any): Comunidad {
    return {
      id: raw.id,
      nombre: raw.nombre,
      descripcion: raw.descripcion ?? undefined,
      imagenUrl: raw.imagenUrl ?? undefined,
      bannerUrl: raw.bannerUrl ?? undefined,
      tipo: raw.tipo,
      referenciaId: raw.referenciaId ?? undefined,
      esOficial: raw.esOficial,
      esPrivada: raw.esPrivada ?? false,
      totalMiembros: raw.totalMiembros,
      creadoPor: raw.creadoPor ?? undefined,
      creadoEn: raw.creadoEn,
      miembrosAvatares: raw.miembros?.map((m: any) => m.usuario?.avatarUrl).filter(Boolean) || [],
    }
  }

  async findById(id: string): Promise<Comunidad | null> {
    const raw = await prisma.comunidad.findUnique({ where: { id } })
    return raw ? this.mapear(raw) : null
  }

  async findMany(tipo?: string, page = 1, limit = 20): Promise<Comunidad[]> {
    const baseWhere: any = tipo ? { tipo: tipo as any } : {}
    const rows = await prisma.comunidad.findMany({
      where: baseWhere,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { totalMiembros: 'desc' },
      include: {
        miembros: {
          take: 3,
          include: { usuario: { select: { avatarUrl: true } } },
        },
      },
    })
    return rows.map((r: any) => this.mapear(r))
  }

  async create(data: Partial<Comunidad>): Promise<Comunidad> {
    const raw = await prisma.comunidad.create({
      data: {
        nombre: data.nombre!,
        descripcion: data.descripcion,
        imagenUrl: data.imagenUrl,
        bannerUrl: data.bannerUrl,
        tipo: data.tipo!,
        referenciaId: data.referenciaId,
        esPrivada: data.esPrivada ?? false,
        creadoPor: data.creadoPor,
        totalMiembros: data.creadoPor ? 1 : 0,
      },
    })
    // El creador se une automáticamente como admin
    if (data.creadoPor) {
      await prisma.miembro.create({
        data: { usuarioId: data.creadoPor, comunidadId: raw.id, rol: 'admin' },
      })
    }
    return this.mapear(raw)
  }

  async update(id: string, data: Partial<Comunidad>): Promise<Comunidad> {
    const raw = await prisma.comunidad.update({
      where: { id },
      data: {
        descripcion: data.descripcion,
        imagenUrl: data.imagenUrl,
        bannerUrl: data.bannerUrl,
        tipo: data.tipo,
        esPrivada: data.esPrivada !== undefined ? data.esPrivada : undefined,
      },
    })
    return this.mapear(raw)
  }

  async delete(id: string): Promise<void> {
    await prisma.comunidad.delete({ where: { id } })
  }

  async unirse(usuarioId: string, comunidadId: string, conInvitacion = false): Promise<{ estado: 'unido' | 'pendiente' }> {
    const isBanned = await prisma.comunidadBaneo.findUnique({
      where: {
        comunidadId_usuarioId: {
          comunidadId,
          usuarioId
        }
      }
    })
    
    if (isBanned) {
      throw new DomainError('Estás baneado de esta comunidad', 403)
    }

    const yaEs = await this.esMiembro(usuarioId, comunidadId)
    if (yaEs) {
      return { estado: 'unido' }
    }

    const comunidad = await prisma.comunidad.findUnique({ where: { id: comunidadId } })
    if (!comunidad) {
      throw new DomainError('Comunidad no encontrada', 404)
    }

    // Si la comunidad es privada y NO viene por enlace de invitación, crear solicitud pendiente
    if (comunidad.esPrivada && !conInvitacion) {
      await prisma.comunidadSolicitud.upsert({
        where: { comunidadId_usuarioId: { comunidadId, usuarioId } },
        update: { estado: 'pendiente' },
        create: { comunidadId, usuarioId, estado: 'pendiente' },
      })
      return { estado: 'pendiente' }
    }

    // Si es pública o entra con enlace de invitación, unir directamente
    await prisma.$transaction([
      prisma.miembro.create({
        data: { usuarioId, comunidadId },
      }),
      prisma.comunidad.update({
        where: { id: comunidadId },
        data: { totalMiembros: { increment: 1 } },
      }),
      prisma.comunidadSolicitud.deleteMany({
        where: { comunidadId, usuarioId },
      }),
    ])

    return { estado: 'unido' }
  }

  async listarSolicitudes(comunidadId: string, adminId: string): Promise<Record<string, unknown>[]> {
    const miMiembro = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { usuarioId: adminId, comunidadId } },
    })
    if (!miMiembro || (miMiembro.rol !== 'admin' && miMiembro.rol !== 'moderador')) {
      throw new DomainError('No tienes permisos para ver solicitudes', 403)
    }

    const solicitudes = await prisma.comunidadSolicitud.findMany({
      where: { comunidadId, estado: 'pendiente' },
      include: {
        usuario: { select: { id: true, username: true, nombreDisplay: true, avatarUrl: true } },
      },
      orderBy: { creadoEn: 'desc' },
    })

    return solicitudes
  }

  async responderSolicitud(
    comunidadId: string,
    solicitudId: string,
    adminId: string,
    aceptar: boolean
  ): Promise<void> {
    const miMiembro = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { usuarioId: adminId, comunidadId } },
    })
    if (!miMiembro || (miMiembro.rol !== 'admin' && miMiembro.rol !== 'moderador')) {
      throw new DomainError('No tienes permisos para gestionar solicitudes', 403)
    }

    const solicitud = await prisma.comunidadSolicitud.findUnique({
      where: { id: solicitudId },
    })
    if (!solicitud || solicitud.comunidadId !== comunidadId) {
      throw new DomainError('Solicitud no encontrada', 404)
    }

    if (aceptar) {
      const yaEs = await this.esMiembro(solicitud.usuarioId, comunidadId)
      if (!yaEs) {
        await prisma.$transaction([
          prisma.miembro.create({
            data: { usuarioId: solicitud.usuarioId, comunidadId },
          }),
          prisma.comunidad.update({
            where: { id: comunidadId },
            data: { totalMiembros: { increment: 1 } },
          }),
          prisma.comunidadSolicitud.update({
            where: { id: solicitudId },
            data: { estado: 'aceptada' },
          }),
        ])
      } else {
        await prisma.comunidadSolicitud.delete({ where: { id: solicitudId } })
      }
    } else {
      await prisma.comunidadSolicitud.update({
        where: { id: solicitudId },
        data: { estado: 'rechazada' },
      })
    }
  }

  async obtenerEstadoMembresia(
    usuarioId: string | undefined,
    comunidadId: string
  ): Promise<{ esMiembro: boolean; solicitudPendiente: boolean; miRol: string | null }> {
    if (!usuarioId) {
      return { esMiembro: false, solicitudPendiente: false, miRol: null }
    }

    const miembro = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { usuarioId, comunidadId } },
    })
    if (miembro) {
      return { esMiembro: true, solicitudPendiente: false, miRol: miembro.rol }
    }

    const solicitud = await prisma.comunidadSolicitud.findUnique({
      where: { comunidadId_usuarioId: { comunidadId, usuarioId } },
    })

    return {
      esMiembro: false,
      solicitudPendiente: solicitud?.estado === 'pendiente',
      miRol: null,
    }
  }

  async salir(usuarioId: string, comunidadId: string): Promise<void> {
    const yaEs = await this.esMiembro(usuarioId, comunidadId)
    if (yaEs) {
      await prisma.$transaction([
        prisma.miembro.delete({ where: { usuarioId_comunidadId: { usuarioId, comunidadId } },
        }),
        prisma.comunidad.update({
          where: { id: comunidadId },
          data: { totalMiembros: { decrement: 1 } },
        }),
      ])
    }
  }

  async esMiembro(usuarioId: string, comunidadId: string): Promise<boolean> {
    const m = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { usuarioId, comunidadId } },
    })
    return !!m
  }

  async buscar(q: string): Promise<Record<string, unknown>[]> {
    return prisma.comunidad.findMany({
      where: {
        OR: [
          { nombre: { contains: q, mode: 'insensitive' } },
          { descripcion: { contains: q, mode: 'insensitive' } },
        ],
      },
      take: 50,
      include: {
        creador: { select: { username: true, nombreDisplay: true, avatarUrl: true } },
        _count: { select: { miembros: true, publicaciones: true } },
      },
      orderBy: { creadoEn: 'desc' },
    })
  }

  async listarPublicaciones(
    comunidadId: string,
    seccion?: string,
    page = 1,
    limit = 20,
    usuarioId?: string,
    blockedIds: string[] = []
  ): Promise<any[]> {
    const skip = (page - 1) * limit
    const whereClause: any = { comunidadId }
    if (seccion) whereClause.tema = seccion
    if (blockedIds.length > 0) whereClause.usuarioId = { notIn: blockedIds }

    const posts = await prisma.publicacion.findMany({
      where: whereClause,
      include: {
        usuario: { select: { id: true, username: true, nombreDisplay: true, avatarUrl: true } },
        opciones: { include: { votosUsuarios: { select: { usuarioId: true } } } },
        resena: { include: { anime: { select: { id: true, titulo: true, imagenUrl: true } } } },
        comentarios: {
          where: blockedIds.length > 0 ? { usuarioId: { notIn: blockedIds } } : undefined,
          include: {
            usuario: { select: { id: true, nombreDisplay: true, username: true, avatarUrl: true } },
          },
          orderBy: { creadoEn: 'asc' },
        },
        reacciones: usuarioId ? { where: { usuarioId }, select: { usuarioId: true } } : false,
      },
      orderBy: { creadoEn: 'desc' },
      skip,
      take: limit,
    })

    return posts.map((p: Record<string, any>) => ({
      ...p,
      hasLiked: usuarioId ? (p.reacciones?.length ?? 0) > 0 : false,
      reacciones: undefined,
    }))
  }

  async crearPublicacion(dto: Record<string, any>): Promise<Record<string, unknown>> {
    return prisma.publicacion.create({
      data: {
        comunidadId: dto.comunidadId,
        usuarioId: dto.usuarioId,
        tipo: dto.tipo || 'texto',
        tema: dto.seccion || null,
        titulo: dto.titulo,
        contenido: dto.contenido,
        imagenUrl: dto.imagenUrl,
        resenaId: dto.resenaId,
        opciones:
          dto.tipo === 'encuesta' && dto.opciones && dto.opciones.length > 0
            ? {
                create: dto.opciones.map((opt: Record<string, any> | string) => ({
                  texto: typeof opt === 'string' ? opt : opt.texto,
                  imagenUrl: typeof opt === 'string' ? undefined : opt.imagenUrl,
                })),
              }
            : undefined,
      },
      include: {
        usuario: { select: { id: true, username: true, nombreDisplay: true, avatarUrl: true } },
        opciones: true,
        resena: true,
      },
    })
  }

  async eliminarPublicacion(pubId: string, usuarioId: string): Promise<void> {
    const pub = await prisma.publicacion.findUnique({ where: { id: pubId } })
    if (!pub) throw new DomainError('Publicación no encontrada', 404)

    let autorizado = pub.usuarioId === usuarioId
    if (!autorizado && pub.comunidadId) {
      const miembro = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { usuarioId, comunidadId: pub.comunidadId } },
      })
      if (miembro && (miembro.rol === 'admin' || miembro.rol === 'moderador')) {
        autorizado = true
      }
    }
    if (!autorizado) throw new DomainError('No autorizado', 403)
    await prisma.publicacion.delete({ where: { id: pubId } })
  }

  async editarPublicacion(
    pubId: string,
    usuarioId: string,
    contenido: string
  ): Promise<Record<string, unknown>> {
    if (!contenido || contenido.trim() === '')
      throw new DomainError('El contenido no puede estar vacío', 400)
    const pub = await prisma.publicacion.findUnique({ where: { id: pubId } })
    if (!pub) throw new DomainError('Publicación no encontrada', 404)
    if (pub.usuarioId !== usuarioId) throw new DomainError('No autorizado para editar', 403)
    return prisma.publicacion.update({
      where: { id: pubId },
      data: { contenido: contenido.trim() },
    })
  }

  async votarEncuesta(opcionId: string, usuarioId: string): Promise<{ accion: string }> {
    const opcion = await prisma.opcionEncuesta.findUnique({ where: { id: opcionId } })
    if (!opcion) throw new DomainError('Opción no encontrada', 404)

    const votoPrevio = await prisma.votoEncuesta.findFirst({
      where: { usuarioId, opcion: { publicacionId: opcion.publicacionId } },
    })

    if (votoPrevio) {
      if (votoPrevio.opcionId === opcionId) {
        await prisma.$transaction([
          prisma.votoEncuesta.delete({
            where: { usuarioId_opcionId: { usuarioId, opcionId: votoPrevio.opcionId } },
          }),
          prisma.opcionEncuesta.update({
            where: { id: votoPrevio.opcionId },
            data: { votos: { decrement: 1 } },
          }),
        ])
        return { accion: 'unvoted' }
      } else {
        await prisma.$transaction([
          prisma.votoEncuesta.delete({
            where: { usuarioId_opcionId: { usuarioId, opcionId: votoPrevio.opcionId } },
          }),
          prisma.opcionEncuesta.update({
            where: { id: votoPrevio.opcionId },
            data: { votos: { decrement: 1 } },
          }),
          prisma.votoEncuesta.create({ data: { usuarioId, opcionId } }),
          prisma.opcionEncuesta.update({
            where: { id: opcionId },
            data: { votos: { increment: 1 } },
          }),
        ])
        return { accion: 'changed' }
      }
    }

    await prisma.$transaction([
      prisma.votoEncuesta.create({ data: { usuarioId, opcionId } }),
      prisma.opcionEncuesta.update({ where: { id: opcionId }, data: { votos: { increment: 1 } } }),
    ])
    return { accion: 'voted' }
  }

  async listarMiembros(comunidadId: string): Promise<Record<string, unknown>[]> {
    return prisma.miembro.findMany({
      where: { comunidadId },
      include: {
        usuario: { select: { id: true, username: true, nombreDisplay: true, avatarUrl: true } },
      },
      orderBy: [{ rol: 'asc' }, { unidoEn: 'desc' }],
    })
  }

  async expulsarMiembro(comunidadId: string, objetivoId: string, adminId: string, banear?: boolean): Promise<void> {
    const yo = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { usuarioId: adminId, comunidadId } },
    })
    const objetivo = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { usuarioId: objetivoId, comunidadId } },
    })

    if (!yo || !objetivo) throw new DomainError('Miembro no encontrado', 404)
    if (yo.rol === 'miembro') throw new DomainError('No tienes permisos', 403)
    if (yo.rol === 'moderador' && (objetivo.rol === 'admin' || objetivo.rol === 'moderador')) {
      throw new DomainError('No puedes expulsar a este usuario', 403)
    }
    if (adminId === objetivoId) throw new DomainError('No puedes expulsarte a ti mismo', 400)

    const comunidad = await prisma.comunidad.findUnique({
      where: { id: comunidadId },
      select: { creadoPor: true },
    })
    if (comunidad?.creadoPor === objetivoId) {
      throw new DomainError('No puedes expulsar al creador de la comunidad', 403)
    }

    const operaciones: any[] = [
      prisma.miembro.delete({ where: { usuarioId_comunidadId: { usuarioId: objetivoId, comunidadId } },
      }),
      prisma.comunidad.update({
        where: { id: comunidadId },
        data: { totalMiembros: { decrement: 1 } },
      }),
    ]
    
    if (banear) {
      operaciones.push(
        prisma.comunidadBaneo.upsert({
          where: { comunidadId_usuarioId: { comunidadId, usuarioId: objetivoId } },
          update: {},
          create: { comunidadId, usuarioId: objetivoId, motivo: 'Expulsado por administrador' },
        })
      )
    }

    await prisma.$transaction(operaciones)
  }

  async cambiarRol(
    comunidadId: string,
    objetivoId: string,
    adminId: string,
    rol: string
  ): Promise<void> {
    if (!['admin', 'moderador', 'miembro'].includes(rol)) throw new DomainError('Rol inválido', 400)

    const yo = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { usuarioId: adminId, comunidadId } },
    })
    if (!yo || yo.rol !== 'admin')
      throw new DomainError('Solo los administradores pueden cambiar roles', 403)
    if (adminId === objetivoId) throw new DomainError('No puedes cambiar tu propio rol', 400)

    const comunidad = await prisma.comunidad.findUnique({
      where: { id: comunidadId },
      select: { creadoPor: true },
    })
    if (comunidad?.creadoPor === objetivoId) {
      throw new DomainError('No se puede cambiar el rol del creador de la comunidad', 403)
    }

    const objetivo = await prisma.miembro.findUnique({ where: { usuarioId_comunidadId: { usuarioId: objetivoId, comunidadId } },
    })
    if (!objetivo) throw new DomainError('Miembro no encontrado', 404)

    await prisma.miembro.update({ where: { usuarioId_comunidadId: { usuarioId: objetivoId, comunidadId } },
      data: { rol: rol as any },
    })
  }

  async comentarPublicacion(
    pubId: string,
    usuarioId: string,
    contenido: string
  ): Promise<Record<string, unknown>> {
    if (!contenido?.trim()) throw new DomainError('Comentario vacío', 400)
    const pub = await prisma.publicacion.findUnique({ where: { id: pubId } })
    if (!pub) throw new DomainError('Publicación no encontrada', 404)
    await asegurarSinBloqueo(usuarioId, pub.usuarioId)

    const [comentario, _pub] = await prisma.$transaction([
      prisma.comentario.create({
        data: { usuarioId, publicacionId: pubId, contenido: contenido.trim() },
        include: {
          usuario: { select: { id: true, username: true, nombreDisplay: true, avatarUrl: true } },
        },
      }),
      prisma.publicacion.update({
        where: { id: pubId },
        data: { totalComentarios: { increment: 1 } },
      }),
    ])
    return comentario
  }
}
