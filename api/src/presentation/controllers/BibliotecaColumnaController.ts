import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import {
  ObtenerColumnasBiblioteca,
  GuardarColumnaBiblioteca,
  QuitarColumnaGuardada,
  GenerarInviteColumna,
  AceptarInviteColumna,
  CrearColumnaBiblioteca,
  ActualizarColumnaBiblioteca,
  EliminarColumnaBiblioteca,
} from '../../application/usecases/biblioteca/BibliotecaUseCases'

export class BibliotecaColumnaController {
  constructor(
    private obtenerColumnasBiblioteca: ObtenerColumnasBiblioteca,
    private guardarColumnaBiblioteca: GuardarColumnaBiblioteca,
    private quitarColumnaGuardadaUseCase: QuitarColumnaGuardada,
    private generarInviteColumna: GenerarInviteColumna,
    private aceptarInviteColumna: AceptarInviteColumna,
    private crearColumnaBiblioteca: CrearColumnaBiblioteca,
    private actualizarColumnaBiblioteca: ActualizarColumnaBiblioteca,
    private eliminarColumnaBiblioteca: EliminarColumnaBiblioteca
  ) {}

  getColumnas = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.usuarioId
      const resultado = await this.obtenerColumnasBiblioteca.execute(targetUserId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  guardarColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      await this.guardarColumnaBiblioteca.execute(columnaId, req.userId)
      res.json({ message: 'Lista guardada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  quitarColumnaGuardada = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      await this.quitarColumnaGuardadaUseCase.execute(columnaId, req.userId)
      res.json({ message: 'Lista removida de guardados' })
    } catch (err) {
      next(err)
    }
  }

  generarInvite = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      const inviteUrl = await this.generarInviteColumna.execute(columnaId, req.userId)
      res.json({ url: inviteUrl })
    } catch (err) {
      next(err)
    }
  }

  aceptarInvite = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.body
      await this.aceptarInviteColumna.execute(columnaId, req.userId)
      res.json({ mensaje: 'Invitación aceptada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  crearColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const nueva = await this.crearColumnaBiblioteca.execute(req.userId, req.body)
      res.status(201).json(nueva)
    } catch (err) {
      next(err)
    }
  }

  actualizarColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      const actualizada = await this.actualizarColumnaBiblioteca.execute(
        columnaId,
        req.userId,
        req.body
      )
      res.json(actualizada)
    } catch (err) {
      next(err)
    }
  }

  eliminarColumna = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { columnaId } = req.params
      await this.eliminarColumnaBiblioteca.execute(columnaId, req.userId)
      res.json({ message: 'Lista eliminada correctamente' })
    } catch (err) {
      next(err)
    }
  }
}
