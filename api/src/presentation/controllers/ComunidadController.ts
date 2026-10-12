import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import {
  CrearComunidad,
  EditarComunidad,
  EliminarComunidad,
  UnirseComunidad,
  SalirComunidad,
  BuscarComunidades,
  ListarPublicacionesComunidadDirecto,
  CrearPublicacionComunidad,
  EliminarPublicacionComunidad,
  EditarPublicacionComunidad,
  VotarEncuestaComunidad,
  ListarMiembrosComunidad,
  ExpulsarMiembro,
  CambiarRolMiembro,
  ComentarPublicacionComunidad,
  ListarSolicitudes,
  ResponderSolicitud,
  ListarComunidades,
  ObtenerDetalleComunidad,
  ObtenerEstadoMembresia,
} from '../../application/usecases/comunidad/ComunidadUseCases'

export class ComunidadController {
  constructor(
    private readonly listarComunidadesUseCase: ListarComunidades,
    private readonly obtenerDetalleComunidadUseCase: ObtenerDetalleComunidad,
    private readonly crearComunidadUseCase: CrearComunidad,
    private readonly editarComunidadUseCase: EditarComunidad,
    private readonly eliminarComunidadUseCase: EliminarComunidad,
    private readonly unirseComunidad: UnirseComunidad,
    private readonly salirComunidadUseCase: SalirComunidad,
    private readonly buscarComunidades: BuscarComunidades,
    private readonly listarPublicacionesComunidadDirecto: ListarPublicacionesComunidadDirecto,
    private readonly crearPublicacionComunidad: CrearPublicacionComunidad,
    private readonly eliminarPublicacionComunidad: EliminarPublicacionComunidad,
    private readonly editarPublicacionComunidad: EditarPublicacionComunidad,
    private readonly votarEncuestaComunidad: VotarEncuestaComunidad,
    private readonly listarMiembrosComunidad: ListarMiembrosComunidad,
    private readonly expulsarMiembroUseCase: ExpulsarMiembro,
    private readonly cambiarRolMiembro: CambiarRolMiembro,
    private readonly comentarPublicacionComunidad: ComentarPublicacionComunidad,
    private readonly listarSolicitudesUseCase: ListarSolicitudes,
    private readonly responderSolicitudUseCase: ResponderSolicitud,
    private readonly obtenerEstadoMembresiaUseCase?: ObtenerEstadoMembresia
  ) {}

  listar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tipo = req.query.tipo as string | undefined
      const page = Number(req.query.page) || 1
      const limit = Number(req.query.limit) || 20
      const resultado = await this.listarComunidadesUseCase.execute(tipo, page, limit)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  buscar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const q = String(req.query.q ?? '').trim()
      if (q.length < 2) return res.json([])
      const comunidades = await this.buscarComunidades.execute(q)
      res.json(comunidades)
    } catch (err) {
      next(err)
    }
  }

  detalle = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const comunidad = await this.obtenerDetalleComunidadUseCase.execute(req.params.id)
      res.json(comunidad)
    } catch (err) {
      next(err)
    }
  }


  publicaciones = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const page = Number(req.query.page) || 1
      const limit = Number(req.query.limit) || 20
      const seccion = req.query.seccion as string | undefined
      const posts = await this.listarPublicacionesComunidadDirecto.execute(
        req.params.id,
        seccion,
        page,
        limit,
        req.userId
      )
      res.json({ comunidadId: req.params.id, publicaciones: posts })
    } catch (err) {
      next(err)
    }
  }

  crear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resultado = await this.crearComunidadUseCase.execute({
        nombre: req.body.nombre,
        descripcion: req.body.descripcion,
        imagenUrl: req.body.imagenUrl,
        bannerUrl: req.body.bannerUrl,
        tipo: req.body.tipo ?? 'anime',
        esPrivada: req.body.esPrivada,
        creadoPor: req.userId,
      })
      res.status(201).json(resultado)
    } catch (err) {
      next(err)
    }
  }

  editar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resultado = await this.editarComunidadUseCase.execute(req.params.id, req.userId, {
        nombre: req.body.nombre,
        descripcion: req.body.descripcion,
        imagenUrl: req.body.imagenUrl,
        bannerUrl: req.body.bannerUrl,
        tipo: req.body.tipo,
        esPrivada: req.body.esPrivada,
      })
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  eliminar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.eliminarComunidadUseCase.execute(req.params.id, req.userId)
      res.json({ mensaje: 'Comunidad eliminada con éxito' })
    } catch (err) {
      next(err)
    }
  }

  unirse = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const conInvitacion = req.body?.conInvitacion === true || req.query?.invite === 'true'
      const result = await this.unirseComunidad.execute(req.userId, req.params.id, conInvitacion)
      res.json({
        mensaje:
          result.estado === 'pendiente' ? 'Solicitud enviada al líder' : 'Te uniste a la comunidad',
        estado: result.estado,
      })
    } catch (err) {
      next(err)
    }
  }

  salir = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.salirComunidadUseCase.execute(req.userId, req.params.id)
      res.json({ mensaje: 'Saliste de la comunidad' })
    } catch (err) {
      next(err)
    }
  }

  obtenerEstadoMembresia = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!this.obtenerEstadoMembresiaUseCase) {
        return res.json({ esMiembro: false, rol: null })
      }
      const estado = await this.obtenerEstadoMembresiaUseCase.execute(
        req.userId,
        req.params.id
      )
      res.json(estado)
    } catch (err) {
      next(err)
    }
  }

  listarSolicitudes = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const solicitudes = await this.listarSolicitudesUseCase.execute(req.params.id, req.userId)
      res.json(solicitudes)
    } catch (err) {
      next(err)
    }
  }

  responderSolicitud = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { solicitudId, aceptar } = req.body
      await this.responderSolicitudUseCase.execute(solicitudId, req.userId, aceptar)
      res.json({ mensaje: aceptar ? 'Solicitud aceptada' : 'Solicitud rechazada' })
    } catch (err) {
      next(err)
    }
  }

  publicar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { tipo, titulo, contenido, imagenUrl, opciones, resenaId, seccion } = req.body

      const nuevaPub = await this.crearPublicacionComunidad.execute({
        comunidadId: req.params.id,
        usuarioId: req.userId,
        tipo,
        seccion,
        titulo,
        contenido,
        imagenUrl,
        resenaId,
        opciones,
      })
      res.status(201).json(nuevaPub)
    } catch (err) {
      next(err)
    }
  }

  eliminarPublicacion = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.eliminarPublicacionComunidad.execute(req.params.pubId, req.userId)
      res.json({ mensaje: 'Publicación eliminada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  editarPublicacion = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { contenido } = req.body
      await this.editarPublicacionComunidad.execute(req.params.pubId, req.userId, contenido)
      res.json({ mensaje: 'Publicación actualizada' })
    } catch (err) {
      next(err)
    }
  }

  votarEncuesta = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const opcionId = req.body.opcionId
      const resultado = await this.votarEncuestaComunidad.execute(opcionId, req.userId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  listarMiembros = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const miembros = await this.listarMiembrosComunidad.execute(req.params.id)
      res.json(miembros)
    } catch (err) {
      next(err)
    }
  }

  expulsarMiembro = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { id: comunidadId, usuarioId: objetivoId } = req.params
      const { banear } = req.body
      await this.expulsarMiembroUseCase.execute(comunidadId, objetivoId, req.userId, banear)
      res.json({ mensaje: banear ? 'Miembro expulsado y baneado' : 'Miembro expulsado' })
    } catch (err) {
      next(err)
    }
  }

  cambiarRol = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { id: comunidadId, usuarioId: objetivoId } = req.params
      const { rol } = req.body
      await this.cambiarRolMiembro.execute(comunidadId, objetivoId, req.userId, rol)
      res.json({ mensaje: 'Rol actualizado' })
    } catch (err) {
      next(err)
    }
  }

  comentar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { pubId } = req.params
      const { contenido } = req.body
      const comentario = await this.comentarPublicacionComunidad.execute(
        pubId,
        req.userId,
        contenido
      )
      res.status(201).json(comentario)
    } catch (err) {
      next(err)
    }
  }

  likePublicacion = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      // Placeholder hasta que se implemente el caso de uso de likes
      res.json({ mensaje: 'Like registrado', publicacionId: req.params.pubId })
    } catch (err) {
      next(err)
    }
  }
}
