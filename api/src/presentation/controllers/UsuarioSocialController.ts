import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { ToggleSeguir } from '../../application/usecases/usuario/ToggleSeguir'
import {
  BloquearUsuario,
  DesbloquearUsuario,
  ListarBloqueados,
} from '../../application/usecases/usuario/Bloqueos'
import {
  ListarSeguidores,
  ListarSiguiendo,
  BuscarUsuarios,
  ObtenerUsuariosSugeridos,
} from '../../application/usecases/usuario/UsuarioQueryUseCases'

export class UsuarioSocialController {
  constructor(
    private toggleSeguirUseCase: ToggleSeguir,
    private bloquearUsuario: BloquearUsuario,
    private desbloquearUsuario: DesbloquearUsuario,
    private listarBloqueados: ListarBloqueados,
    private listarSeguidores: ListarSeguidores,
    private listarSiguiendo: ListarSiguiendo,
    private buscarUsuarios: BuscarUsuarios,
    private obtenerUsuariosSugeridos: ObtenerUsuariosSugeridos
  ) {}

  seguir = async (req: AuthRequest, res: Response, next: NextFunction) => {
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
