import { prisma } from '../database/prisma/client'
import { IComunidadRepository } from '../../domain/repositories/IComunidadRepository'
import { Comunidad } from '../../domain/entities/Comunidad'
import { Comunidad as PrismaComunidad, RolMiembro, TipoComunidad, TipoPublicacion } from '@prisma/client'

import {
  CrearPublicacionComunidadDTO,
  MiembroDTO,
  PublicacionDTO,
  SolicitudDTO,
  OpcionEncuestaDTO,
} from '../../domain/repositories/IComunidadRepository'

export class PrismaComunidadRepository implements IComunidadRepository {
  // ─── Mapeo ─────────────────────────────────────────────────────────────────

  private mapear(
    raw: PrismaComunidad & { miembros?: { usuario?: { avatarUrl?: string | null } }[] }
  ): Comunidad {
    return {
      id: raw.id,
      nombre: raw.nombre,
      descripcion: raw.descripcion ?? undefined,
      imagenUrl: raw.imagenUrl ?? undefined,
      bannerUrl: raw.bannerUrl ?? undefined,
      tipo: raw.tipo,
      referenciaId: raw.referenciaId ?? undefined,
      esOficial: raw.esOficial,
      esPrivada: raw.esPrivada,
      totalMiembros: raw.totalMiembros,
      creadoPor: raw.creadoPor ?? undefined,
      creadoEn: raw.creadoEn,
      miembrosAvatares:
        raw.miembros?.map((m) => m.usuario?.avatarUrl).filter((a): a is string => Boolean(a)) || [],
    }
  }

  // ─── Consultas de comunidad ────────────────────────────────────────────────

  async findById(id: string): Promise<Comunidad | null> {
    const raw = await prisma.comunidad.findUnique({ where: { id } })
    return raw ? this.mapear(raw) : null
  }

  async findMany(tipo?: string, page = 1, limit = 20): Promise<Comunidad[]> {
    const baseWhere = tipo ? { tipo: tipo as TipoComunidad } : {}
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
    return rows.map((r) => this.mapear(r))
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

  async buscar(q: string): Promise<Comunidad[]> {
    const rows = await prisma.comunidad.findMany({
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
    return rows.map((r) => this.mapear(r))
  }

  // ─── Membresía ─────────────────────────────────────────────────────────────

  async esMiembro(usuarioId: string, comunidadId: string): Promise<boolean> {
    const m = await prisma.miembro.findUnique({
      where: { usuarioId_comunidadId: { usuarioId, comunidadId } },
    })
    return !!m
  }

  async obtenerRolMiembro(usuarioId: string, comunidadId: string): Promise<{ rol: string } | null> {
    const m = await prisma.miembro.findUnique({
      where: { usuarioId_comunidadId: { comunidadId, usuarioId } },
    })
    return m ? { rol: m.rol } : null
  }

  async agregarMiembro(usuarioId: string, comunidadId: string): Promise<void> {
    await prisma.$transaction([
      prisma.miembro.create({ data: { usuarioId, comunidadId } }),
      prisma.comunidad.update({
        where: { id: comunidadId },
        data: { totalMiembros: { increment: 1 } },
      }),
    ])
  }

  async eliminarMiembro(usuarioId: string, comunidadId: string): Promise<void> {
    await prisma.$transaction([
      prisma.miembro.delete({ where: { usuarioId_comunidadId: { comunidadId, usuarioId } } }),
      prisma.comunidad.update({
        where: { id: comunidadId },
        data: { totalMiembros: { decrement: 1 } },
      }),
    ])
  }

  async actualizarRol(usuarioId: string, comunidadId: string, rol: string): Promise<void> {
    await prisma.miembro.update({
      where: { usuarioId_comunidadId: { comunidadId, usuarioId } },
      data: { rol: rol as RolMiembro },
    })
  }

  async isBanned(usuarioId: string, comunidadId: string): Promise<boolean> {
    const b = await prisma.comunidadBaneo.findUnique({
      where: { comunidadId_usuarioId: { comunidadId, usuarioId } },
    })
    return !!b
  }

  async banearUsuario(usuarioId: string, comunidadId: string): Promise<void> {
    await prisma.comunidadBaneo.create({ data: { comunidadId, usuarioId } })
  }

  async obtenerEstadoMembresia(
    usuarioId: string | undefined,
    comunidadId: string
  ): Promise<{ esMiembro: boolean; solicitudPendiente: boolean; miRol: string | null }> {
    if (!usuarioId) return { esMiembro: false, solicitudPendiente: false, miRol: null }

    const miembro = await prisma.miembro.findUnique({
      where: { usuarioId_comunidadId: { usuarioId, comunidadId } },
    })
    if (miembro) return { esMiembro: true, solicitudPendiente: false, miRol: miembro.rol }

    const solicitud = await prisma.comunidadSolicitud.findUnique({
      where: { comunidadId_usuarioId: { comunidadId, usuarioId } },
    })

    return {
      esMiembro: false,
      solicitudPendiente: solicitud?.estado === 'pendiente',
      miRol: null,
    }
  }

  /**
   * @deprecated La lógica de salida (guards) está en SalirComunidad use case.
   * Este método solo persiste la operación.
   */
  async salir(usuarioId: string, comunidadId: string): Promise<void> {
    await this.eliminarMiembro(usuarioId, comunidadId)
  }

  async listarMiembros(comunidadId: string): Promise<MiembroDTO[]> {
    return prisma.miembro.findMany({
      where: { comunidadId },
      include: {
        usuario: { select: { id: true, username: true, nombreDisplay: true, avatarUrl: true } },
      },
      orderBy: [{ rol: 'asc' }, { unidoEn: 'desc' }],
    })
  }

  // ─── Solicitudes ──────────────────────────────────────────────────────────

  async crearSolicitud(usuarioId: string, comunidadId: string): Promise<void> {
    await prisma.comunidadSolicitud.upsert({
      where: { comunidadId_usuarioId: { comunidadId, usuarioId } },
      update: { estado: 'pendiente' },
      create: { comunidadId, usuarioId, estado: 'pendiente' },
    })
  }

  async obtenerSolicitudes(comunidadId: string): Promise<SolicitudDTO[]> {
    return prisma.comunidadSolicitud.findMany({
      where: { comunidadId, estado: 'pendiente' },
      include: {
        usuario: { select: { id: true, username: true, nombreDisplay: true, avatarUrl: true } },
      },
    })
  }

  async obtenerSolicitud(solicitudId: string): Promise<SolicitudDTO | null> {
    return prisma.comunidadSolicitud.findUnique({
      where: { id: solicitudId },
    })
  }

  async actualizarSolicitud(solicitudId: string, estado: string): Promise<void> {
    await prisma.comunidadSolicitud.update({ where: { id: solicitudId }, data: { estado } })
  }

  // ─── Publicaciones ────────────────────────────────────────────────────────

  async listarPublicaciones(
    comunidadId: string,
    seccion?: string,
    page = 1,
    limit = 20,
    usuarioId?: string,
    blockedIds: string[] = []
  ): Promise<PublicacionDTO[]> {
    const skip = (page - 1) * limit
    const whereClause: Record<string, unknown> = { comunidadId }
    if (seccion) whereClause.tema = seccion
    if (blockedIds.length > 0) whereClause.usuarioId = { notIn: blockedIds }

    const posts = await prisma.publicacion.findMany({
      where: whereClause as NonNullable<Parameters<typeof prisma.publicacion.findMany>[0]>['where'],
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

    return posts.map((p) => ({
      ...p,
      hasLiked:
        usuarioId && 'reacciones' in p && Array.isArray(p.reacciones)
          ? p.reacciones.length > 0
          : false,
      reacciones: undefined,
    })) as PublicacionDTO[]
  }

  async crearPublicacion(dto: CrearPublicacionComunidadDTO): Promise<PublicacionDTO> {
    // Campo a campo: el modelo no tiene `seccion` (la pestaña va en `tema`, que es lo que
    // filtra listarPublicaciones) y `opciones` es una relación, no una lista de textos.
    const tipo = (dto.tipo || 'texto') as TipoPublicacion
    const opciones = (dto.opciones ?? []).map((o) => o.trim()).filter(Boolean)
    return prisma.publicacion.create({
      include: { usuario: true, opciones: true },
      data: {
        comunidadId: dto.comunidadId,
        usuarioId: dto.usuarioId,
        tipo,
        tema: dto.seccion || undefined,
        titulo: dto.titulo || undefined,
        contenido: dto.contenido || undefined,
        imagenUrl: dto.imagenUrl || undefined,
        resenaId: dto.resenaId || undefined,
        opciones:
          tipo === 'encuesta' && opciones.length > 0
            ? { create: opciones.map((texto) => ({ texto })) }
            : undefined,
      },
    })
  }

  async obtenerPublicacion(pubId: string): Promise<PublicacionDTO | null> {
    return prisma.publicacion.findUnique({ include: { usuario: true }, where: { id: pubId } })
  }

  async eliminarPublicacionById(pubId: string): Promise<void> {
    await prisma.publicacion.delete({ where: { id: pubId } })
  }

  async editarPublicacionById(pubId: string, contenido: string): Promise<void> {
    await prisma.publicacion.update({
      where: { id: pubId },
      data: { contenido, editadoEn: new Date() },
    })
  }

  async crearComentarioPub(pubId: string, usuarioId: string, contenido: string): Promise<unknown> {
    const c = await prisma.comentario.create({
      data: { publicacionId: pubId, usuarioId, contenido },
      include: { usuario: { select: { id: true, username: true, avatarUrl: true, rol: true } } },
    })
    await prisma.publicacion.update({
      where: { id: pubId },
      data: { totalComentarios: { increment: 1 } },
    })
    return c
  }

  // ─── Encuestas ─────────────────────────────────────────────────────────────

  async obtenerOpcionEncuesta(opcionId: string): Promise<OpcionEncuestaDTO | null> {
    return prisma.opcionEncuesta.findUnique({
      where: { id: opcionId },
      include: { publicacion: true },
    })
  }

  async haVotadoEncuesta(publicacionId: string, usuarioId: string): Promise<boolean> {
    const v = await prisma.votoEncuesta.findFirst({
      where: { usuarioId, opcion: { publicacionId } },
    })
    return !!v
  }

  async registrarVotoEncuesta(opcionId: string, usuarioId: string): Promise<void> {
    await prisma.$transaction([
      prisma.votoEncuesta.create({ data: { usuarioId, opcionId } }),
      prisma.opcionEncuesta.update({ where: { id: opcionId }, data: { votos: { increment: 1 } } }),
    ])
  }
}
