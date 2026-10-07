import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { IUsuarioRepository } from '../../domain/repositories/IUsuarioRepository'
import { ComprobarBloqueo } from '../../application/usecases/usuario/Bloqueos'
import { ActualizarPerfil } from '../../application/usecases/usuario/ActualizarPerfil'
import { EliminarCuenta } from '../../application/usecases/usuario/EliminarCuenta'
import { ToggleSeguir } from '../../application/usecases/usuario/ToggleSeguir'
import { BloquearUsuario } from '../../application/usecases/usuario/Bloqueos'
import { DesbloquearUsuario } from '../../application/usecases/usuario/Bloqueos'
import { ListarBloqueados } from '../../application/usecases/usuario/Bloqueos'

export class UsuarioController {
  constructor(
    private usuarioDataService: IUsuarioRepository,
    private comprobarBloqueo: ComprobarBloqueo,
    private actualizarPerfil: ActualizarPerfil,
    private eliminarCuentaUseCase: EliminarCuenta,
    private toggleSeguirUseCase: ToggleSeguir,
    private bloquearUsuario: BloquearUsuario,
    private desbloquearUsuario: DesbloquearUsuario,
    private listarBloqueados: ListarBloqueados
  ) {}

  me = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const usuario = await this.usuarioDataService.findByIdRaw(req.userId)
      if (!usuario) throw new DomainError('Usuario no encontrado', 404)
      res.json(usuario)
    } catch (err) {
      next(err)
    }
  }

  perfil = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const usuario = await this.usuarioDataService.findPerfilPorUsername(req.params.username)
      if (!usuario) throw new DomainError('Usuario no encontrado', 404)

      // Un perfil bloqueado (en cualquier dirección) se comporta como inexistente
      if (req.userId && (await this.comprobarBloqueo.execute(req.userId, usuario.id))) {
        throw new DomainError('Usuario no encontrado', 404)
      }

      let esSeguido = false
      if (req.userId) {
        const estado = await this.usuarioDataService.obtenerEstadoSeguimiento(
          req.userId,
          usuario.id
        )
        esSeguido = estado === 'aceptado'
      }

      res.json({
        ...usuario,
        totalAnimesLista: usuario._count?.lista ?? 0,
        totalResenas: usuario._count?.resenas ?? 0,
        totalSeguidores: usuario._count?.seguidores ?? 0,
        totalSiguiendo: usuario._count?.siguiendo ?? 0,
        esSeguido,
      })
    } catch (err) {
      next(err)
    }
  }

  actualizar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const usuario = await this.actualizarPerfil.execute({
        usuarioId: req.userId,
        ...req.body,
      })
      res.json(usuario)
    } catch (err) {
      next(err)
    }
  }

  eliminarCuenta = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.eliminarCuentaUseCase.execute(req.userId)
      res.json({ message: 'Cuenta eliminada exitosamente' })
    } catch (err) {
      next(err)
    }
  }

  toggleSeguir = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resultado = await this.toggleSeguirUseCase.execute({
        seguidorId: req.userId,
        seguidoId: req.params.id,
      })
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  seguidores = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const seguidores = await this.usuarioDataService.findSeguidores(id)
      res.json({ usuarioId: id, usuarios: seguidores.map((s) => s.seguidor) })
    } catch (err) {
      next(err)
    }
  }

  siguiendo = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const siguiendo = await this.usuarioDataService.findSiguiendo(id)
      res.json({ usuarioId: id, usuarios: siguiendo.map((s) => s.seguido) })
    } catch (err) {
      next(err)
    }
  }
  buscar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const q = String(req.query.q ?? '').trim()
      if (q.length < 2) return res.json([])

      const usuarios = await this.usuarioDataService.buscarUsuarios(q)

      res.json(usuarios)
    } catch (err) {
      next(err)
    }
  }

  sugeridos = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // Si el usuario está autenticado, excluimos al propio usuario
      // y a los que ya sigue. Por simplicidad ahora, solo devolvemos 4 usuarios aleatorios
      // excluyendo al usuario actual.
      let excludedIds: string[] = []

      if (req.userId) {
        excludedIds.push(req.userId)
        excludedIds.push(...(await this.usuarioDataService.findSeguidoIds(req.userId)))
      }

      const all = req.query.all === 'true'
      let sugeridos = await this.usuarioDataService.findSugeridos(excludedIds, all ? 50 : 4)

      res.json(all ? { usuarios: sugeridos } : sugeridos)
    } catch (err) {
      next(err)
    }
  }

  actividad = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const username = req.params.username
      const usuario = await this.usuarioDataService.findByUsername(username)
      if (!usuario) throw new DomainError('Usuario no encontrado', 404)

      const limit = Number(req.query.limit) || 20
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : null

      const { publicaciones, resenas } = await this.usuarioDataService.findActividad(
        usuario.id,
        req.userId,
        cursor,
        limit
      )

      const mappedResenas = (
        resenas as {
          id: string
          usuario: {
            id: string
            username: string
            nombreDisplay?: string
            avatarUrl?: string
            marcoUrl?: string
          }
          anime: { titulo: string; externalId: string; imagenUrl?: string }
          calificacion: number
          contenido: string
          etiquetas?: string[]
          fechaVisto?: Date | null
          creadoEn: Date
          totalLikes: number
          totalComentarios: number
          reacciones?: any[]
          usuarioId: string
          comentarios?: any[]
        }[]
      ).map((r) => ({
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
        fechaVisto: r.fechaVisto ? r.fechaVisto.toISOString() : null,
        creadoEn: r.creadoEn.toISOString(),
        timestamp: r.creadoEn.getTime(),
        totalLikes: r.totalLikes,
        totalComentarios: r.totalComentarios,
        hasLiked: (r.reacciones?.length ?? 0) > 0,
        likedByTarget: r.usuarioId !== usuario.id,
        comentarios: r.comentarios,
      }))

      const mappedPublicaciones = (
        publicaciones as {
          id: string
          tipo: string
          usuario: {
            id: string
            username: string
            nombreDisplay?: string
            avatarUrl?: string
            marcoUrl?: string
          }
          comunidadId?: string
          comunidad?: { nombre: string; imagenUrl?: string }
          titulo?: string
          contenido: string
          imagenUrl?: string
          resena?: {
            id: string
            anime: { titulo: string; externalId: string; imagenUrl?: string }
            calificacion: number
          }
          resenaPersonaje?: {
            id: string
            personaje: { nombre: string; imagenUrl?: string }
            anime: { titulo: string; externalId: string }
            calificacion: number
            contenido: string
            contieneSpoiler: boolean
          }
          opciones?: {
            id: string
            texto: string
            votos: number
            votosUsuarios: { usuarioId: string }[]
          }[]
          creadoEn: Date
          totalLikes: number
          totalComentarios: number
          reacciones?: any[]
          usuarioId: string
          comentarios?: any[]
        }[]
      ).map((p) => ({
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
              votosUsuarios: { usuarioId: string }[]
            }) => ({
              id: opt.id,
              texto: opt.texto,
              votos: opt.votos,
              hasVoted: opt.votosUsuarios.some(
                (v: { usuarioId: string }) => v.usuarioId === req.userId
              ),
            })
          ) || [],
        creadoEn: p.creadoEn.toISOString(),
        timestamp: p.creadoEn.getTime(),
        totalLikes: p.totalLikes,
        totalComentarios: p.totalComentarios,
        hasLiked: (p.reacciones?.length ?? 0) > 0,
        likedByTarget: p.usuarioId !== usuario.id,
        comentarios: p.comentarios,
      }))

      const feed = [...mappedResenas, ...mappedPublicaciones]
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, limit)
        .map(({ timestamp: _timestamp, ...rest }) => rest)

      res.json(feed)
    } catch (err) {
      next(err)
    }
  }

  registrarDispositivo = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId
      if (!userId) throw new DomainError('No autorizado', 401)

      const { fcmToken, plataforma, modelo } = req.body

      const result = await this.usuarioDataService.upsertDispositivo(
        userId,
        fcmToken,
        plataforma,
        modelo
      )

      res.json({ success: true, dispositivo: result })
    } catch (err) {
      next(err)
    }
  }

  bloquear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.bloquearUsuario.execute(req.userId, req.params.id)
      res.json({ success: true, message: 'Usuario bloqueado' })
    } catch (err) {
      next(err)
    }
  }

  desbloquear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.desbloquearUsuario.execute(req.userId, req.params.id)
      res.json({ success: true, message: 'Usuario desbloqueado' })
    } catch (err) {
      next(err)
    }
  }

  bloqueados = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      res.json(await this.listarBloqueados.execute(req.userId))
    } catch (err) {
      next(err)
    }
  }
}
