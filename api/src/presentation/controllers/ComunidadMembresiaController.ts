import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import {
  UnirseComunidad,
  SalirComunidad,
  ListarMiembrosComunidad,
  ExpulsarMiembro,
  CambiarRolMiembro,
  ListarSolicitudes,
  ResponderSolicitud,
  ObtenerEstadoMembresia,
} from '../../application/usecases/comunidad/ComunidadUseCases'

export class ComunidadMembresiaController {
  constructor(
    private readonly unirseComunidad: UnirseComunidad,
    private readonly salirComunidadUseCase: SalirComunidad,
    private readonly listarMiembrosComunidad: ListarMiembrosComunidad,
    private readonly expulsarMiembroUseCase: ExpulsarMiembro,
    private readonly cambiarRolMiembro: CambiarRolMiembro,
    private readonly listarSolicitudesUseCase: ListarSolicitudes,
    private readonly responderSolicitudUseCase: ResponderSolicitud,
    private readonly obtenerEstadoMembresiaUseCase?: ObtenerEstadoMembresia
  ) {}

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
}
