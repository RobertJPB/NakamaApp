import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { CrearReporte } from '../../application/usecases/reporte/CrearReporte'
import { IUsuarioRepository } from '../../domain/repositories/IUsuarioRepository'
import { ListarReportes } from '../../application/usecases/reporte/ListarReportes'
import { ResolverReporte } from '../../application/usecases/reporte/ResolverReporte'

export class ReporteController {
  constructor(
    private crearReporte: CrearReporte,
    private usuarioDataService: IUsuarioRepository,
    private listarReportes: ListarReportes,
    private resolverReporte: ResolverReporte
  ) {}

  crear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const reporte = await this.crearReporte.execute({
        reportadorId: req.userId,
        reportadoId: req.body.reportadoId,
        tipoContenido: req.body.tipoContenido,
        contenidoId: req.body.contenidoId,
        motivo: req.body.motivo,
        descripcion: req.body.descripcion,
      })
      res.status(201).json(reporte)
    } catch (err) {
      next(err)
    }
  }

  listar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const admin = await this.usuarioDataService.findById(req.userId)
      if (!admin || (admin.role !== 'ADMIN' && admin.role !== 'MOD')) {
        throw new DomainError('Acceso denegado', 403)
      }

      const reportes = await this.listarReportes.execute({
        estado: req.query.estado as string,
      })
      res.json(reportes)
    } catch (err) {
      next(err)
    }
  }

  resolver = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)

      const reporte = await this.resolverReporte.execute({
        adminId: req.userId,
        reporteId: req.params.id,
        estado: req.body.estado,
        notasAdmin: req.body.notasAdmin,
      })
      res.json(reporte)
    } catch (err) {
      next(err)
    }
  }
}
