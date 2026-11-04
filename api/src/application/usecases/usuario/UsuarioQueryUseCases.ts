import {
  IUsuarioCrudRepository,
  IUsuarioDispositivoRepository,
  IUsuarioPerfilRepository,
  IUsuarioSocialRepository,
} from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export class ObtenerUsuarioActual {
  constructor(private readonly usuarioRepo: IUsuarioPerfilRepository) {}

  async execute(userId: string) {
    const usuario = await this.usuarioRepo.findByIdRaw(userId)
    if (!usuario) throw new DomainError('Usuario no encontrado', 404)
    return usuario
  }
}

export class ObtenerAvatarUsuario {
  constructor(private readonly usuarioRepo: IUsuarioCrudRepository) {}

  async execute(username: string): Promise<string | null> {
    const usuario = await this.usuarioRepo.findByUsername(username)
    return usuario?.avatarUrl ?? null
  }
}

export class ObtenerPerfilUsuario {
  constructor(private readonly usuarioRepo: IUsuarioPerfilRepository & IUsuarioSocialRepository) {}

  async execute(username: string) {
    const usuario = await this.usuarioRepo.findPerfilPorUsername(username)
    if (!usuario) throw new DomainError('Usuario no encontrado', 404)
    return usuario
  }

  async obtenerEstadoSeguimiento(seguidorId: string, seguidoId: string) {
    return this.usuarioRepo.obtenerEstadoSeguimiento(seguidorId, seguidoId)
  }
}

export class ListarSeguidores {
  constructor(private readonly usuarioRepo: IUsuarioSocialRepository) {}

  async execute(usuarioId: string) {
    const seguidores = await this.usuarioRepo.findSeguidores(usuarioId)
    return { usuarioId, usuarios: seguidores.map((s) => s.seguidor) }
  }
}

export class ListarSiguiendo {
  constructor(private readonly usuarioRepo: IUsuarioSocialRepository) {}

  async execute(usuarioId: string) {
    const siguiendo = await this.usuarioRepo.findSiguiendo(usuarioId)
    return { usuarioId, usuarios: siguiendo.map((s) => s.seguido) }
  }
}

export class BuscarUsuarios {
  constructor(private readonly usuarioRepo: IUsuarioCrudRepository) {}

  async execute(q: string) {
    if (!q || q.trim().length < 2) return []
    return this.usuarioRepo.buscarUsuarios(q.trim())
  }
}

export class ObtenerUsuariosSugeridos {
  constructor(private readonly usuarioRepo: IUsuarioSocialRepository) {}

  async execute(currentUserId?: string, all = false) {
    const excludedIds: string[] = []
    if (currentUserId) {
      excludedIds.push(currentUserId)
      const seguidos = await this.usuarioRepo.findSeguidoIds(currentUserId)
      excludedIds.push(...seguidos)
    }
    const sugeridos = await this.usuarioRepo.findSugeridos(excludedIds, all ? 50 : 4)
    return all ? { usuarios: sugeridos } : sugeridos
  }
}

export class ObtenerActividadUsuario {
  constructor(private readonly usuarioRepo: IUsuarioCrudRepository & IUsuarioPerfilRepository) {}

  async execute(username: string, viewerId?: string, cursor?: string | null, limit = 20) {
    const usuario = await this.usuarioRepo.findByUsername(username)
    if (!usuario) throw new DomainError('Usuario no encontrado', 404)

    const { publicaciones, resenas } = await this.usuarioRepo.findActividad(
      usuario.id,
      viewerId,
      cursor ?? null,
      limit
    )

    const mappedResenas = resenas.map((r) => ({
      id: r.id,
      tipo: 'resena',
      actorId: r.usuario.id,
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
      fechaVisto: r.fechaVisto
        ? typeof r.fechaVisto === 'string'
          ? r.fechaVisto
          : r.fechaVisto.toISOString()
        : null,
      creadoEn: typeof r.creadoEn === 'string' ? r.creadoEn : r.creadoEn.toISOString(),
      timestamp:
        typeof r.creadoEn === 'string' ? new Date(r.creadoEn).getTime() : r.creadoEn.getTime(),
      totalLikes: r.totalLikes,
      totalComentarios: r.totalComentarios,
      hasLiked: (r.reacciones?.length ?? 0) > 0,
      likedByTarget: r.usuarioId !== usuario.id,
      comentarios: r.comentarios,
    }))

    const mappedPublicaciones = publicaciones.map((p) => ({
      id: p.id,
      tipo: p.tipo,
      actorId: p.usuario.id,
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
          (opt: {
            id: string
            texto: string
            votos: number
            votosUsuarios?: { usuarioId: string }[]
          }) => ({
            id: opt.id,
            texto: opt.texto,
            votos: opt.votos,
            hasVoted: opt.votosUsuarios?.some((v) => v.usuarioId === viewerId) ?? false,
          })
        ) || [],
      creadoEn: typeof p.creadoEn === 'string' ? p.creadoEn : p.creadoEn.toISOString(),
      timestamp:
        typeof p.creadoEn === 'string' ? new Date(p.creadoEn).getTime() : p.creadoEn.getTime(),
      totalLikes: p.totalLikes,
      totalComentarios: p.totalComentarios,
      hasLiked: (p.reacciones?.length ?? 0) > 0,
      likedByTarget: p.usuarioId !== usuario.id,
      comentarios: p.comentarios,
    }))

    return [...mappedResenas, ...mappedPublicaciones]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit)
      .map(({ timestamp: _timestamp, ...rest }) => rest)
  }
}

export class RegistrarDispositivoUsuario {
  constructor(private readonly usuarioRepo: IUsuarioDispositivoRepository) {}

  async execute(userId: string, fcmToken: string, plataforma?: string, modelo?: string) {
    return this.usuarioRepo.upsertDispositivo(userId, fcmToken, plataforma, modelo)
  }
}
