import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { ComprobarBloqueo } from '../../application/usecases/usuario/Bloqueos'
import { ActualizarPerfil } from '../../application/usecases/usuario/ActualizarPerfil'
import { EliminarCuenta } from '../../application/usecases/usuario/EliminarCuenta'
import { ToggleSeguir } from '../../application/usecases/usuario/ToggleSeguir'
import { BloquearUsuario } from '../../application/usecases/usuario/Bloqueos'
import { DesbloquearUsuario } from '../../application/usecases/usuario/Bloqueos'
import { ListarBloqueados } from '../../application/usecases/usuario/Bloqueos'
import {
  ObtenerUsuarioActual,
  ObtenerPerfilUsuario,
  ListarSeguidores,
  ListarSiguiendo,
  BuscarUsuarios,
  ObtenerUsuariosSugeridos,
  ObtenerActividadUsuario,
  RegistrarDispositivoUsuario,
} from '../../application/usecases/usuario/UsuarioQueryUseCases'

export class UsuarioController {
  constructor(
    private obtenerUsuarioActual: ObtenerUsuarioActual,
    private obtenerPerfilUsuario: ObtenerPerfilUsuario,
    private comprobarBloqueo: ComprobarBloqueo,
    private actualizarPerfil: ActualizarPerfil,
    private eliminarCuentaUseCase: EliminarCuenta,
    private toggleSeguirUseCase: ToggleSeguir,
    private bloquearUsuario: BloquearUsuario,
    private desbloquearUsuario: DesbloquearUsuario,
    private listarBloqueados: ListarBloqueados,
    private listarSeguidores: ListarSeguidores,
    private listarSiguiendo: ListarSiguiendo,
    private buscarUsuarios: BuscarUsuarios,
    private obtenerUsuariosSugeridos: ObtenerUsuariosSugeridos,
    private obtenerActividadUsuario: ObtenerActividadUsuario,
    private registrarDispositivoUsuario: RegistrarDispositivoUsuario
  ) {}

  me = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const usuario = await this.obtenerUsuarioActual.execute(req.userId)
      res.json(usuario)
    } catch (err) {
      next(err)
    }
  }

  perfil = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const usuario = await this.obtenerPerfilUsuario.execute(req.params.username)

      // Un perfil bloqueado (en cualquier dirección) se comporta como inexistente
      if (req.userId && (await this.comprobarBloqueo.execute(req.userId, usuario.id))) {
        throw new DomainError('Usuario no encontrado', 404)
      }

      let esSeguido = false
      if (req.userId) {
        const estado = await this.obtenerPerfilUsuario.obtenerEstadoSeguimiento(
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
      const resultado = await this.listarSeguidores.execute(id)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  siguiendo = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params
      const resultado = await this.listarSiguiendo.execute(id)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  buscar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const q = String(req.query.q ?? '').trim()
      const usuarios = await this.buscarUsuarios.execute(q)
      res.json(usuarios)
    } catch (err) {
      next(err)
    }
  }

  sugeridos = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const all = req.query.all === 'true'
      const sugeridos = await this.obtenerUsuariosSugeridos.execute(req.userId, all)
      res.json(sugeridos)
    } catch (err) {
      next(err)
    }
  }

  actividad = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const username = req.params.username
      const limit = Number(req.query.limit) || 20
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : null

      const feed = await this.obtenerActividadUsuario.execute(username, req.userId, cursor, limit)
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
      const result = await this.registrarDispositivoUsuario.execute(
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
