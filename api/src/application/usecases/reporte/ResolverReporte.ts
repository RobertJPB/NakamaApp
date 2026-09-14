import { IUseCase } from '../../interfaces/IUseCase'
import { IReporteRepository } from '../../../domain/repositories/IReporteRepository'
import { AppError } from '../../../presentation/middlewares/error.middleware'
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository'

export interface ResolverReporteDTO {
  adminId: string
  reporteId: string
  estado: 'PENDIENTE' | 'RESUELTO' | 'RECHAZADO'
  notasAdmin?: string
}

export class ResolverReporte implements IUseCase<ResolverReporteDTO, any> {
  constructor(
    private readonly reporteRepo: IReporteRepository,
    private readonly usuarioRepo: IUsuarioRepository
  ) {}

  async execute(input: ResolverReporteDTO) {
    const admin = await this.usuarioRepo.findById(input.adminId)
    if (!admin || (admin.role !== 'ADMIN' && admin.role !== 'MOD')) {
      throw new AppError('No tienes permisos para resolver reportes', 403)
    }

    const reporte = await this.reporteRepo.findById(input.reporteId)
    if (!reporte) throw new AppError('Reporte no encontrado', 404)

    return this.reporteRepo.update(input.reporteId, {
      estado: input.estado,
      resueltoPorId: input.adminId,
      notasAdmin: input.notasAdmin,
    })
  }
}
