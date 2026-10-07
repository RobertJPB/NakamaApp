import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { IUsuarioRepository } from '../../domain/repositories/IUsuarioRepository'
import { ListarNotificaciones } from '../../application/usecases/notificacion/NotificacionUseCases'
import { MarcarTodasLeidas } from '../../application/usecases/notificacion/NotificacionUseCases'
import { MarcarLeida } from '../../application/usecases/notificacion/NotificacionUseCases'

export class NotificacionController {
  constructor(
    private usuarioDataService: IUsuarioRepository,
    private listarNotificaciones: ListarNotificaciones,
    private marcarTodasLeidasUseCase: MarcarTodasLeidas,
    private marcarLeidaUseCase: MarcarLeida
  ) {}

  listar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const blockedIds = await this.usuarioDataService.getBloqueados(req.userId)
      const notificaciones = await this.listarNotificaciones.execute(req.userId, blockedIds)
      res.json(notificaciones)
    } catch (err) {
      next(err)
    }
  }

  marcarTodasLeidas = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.marcarTodasLeidasUseCase.execute(req.userId)
      res.json({ mensaje: 'Todas las notificaciones marcadas como leídas' })
    } catch (err) {
      next(err)
    }
  }

  marcarLeida = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.marcarLeidaUseCase.execute(req.params.id, req.userId)
      res.json({ mensaje: 'Notificación marcada como leída', id: req.params.id })
    } catch (err) {
      next(err)
    }
  }
}
