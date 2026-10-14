import { IUseCase } from '../../interfaces/IUseCase'
import { IReporteRepository } from '../../../domain/repositories/IReporteRepository'
import { Reporte } from '../../../domain/entities/Reporte'
import { DomainError } from '../../../domain/errors/DomainError'
import { IUsuarioCrudRepository } from '../../../domain/repositories/IUsuarioRepository'

export interface ResolverReporteDTO {
  adminId: string
  reporteId: string
  estado: 'PENDIENTE' | 'RESUELTO' | 'RECHAZADO'
  notasAdmin?: string
}

export class ResolverReporte implements IUseCase<ResolverReporteDTO, Reporte> {
  constructor(
    private readonly reporteRepo: IReporteRepository,
    private readonly usuarioRepo: IUsuarioCrudRepository
  ) {}

  async execute(input: ResolverReporteDTO) {
    const admin = await this.usuarioRepo.findById(input.adminId)
    if (!admin || (admin.role !== 'ADMIN' && admin.role !== 'MOD')) {
      throw new DomainError('No tienes permisos para resolver reportes', 403)
    }

    const reporte = await this.reporteRepo.findById(input.reporteId)
    if (!reporte) throw new DomainError('Reporte no encontrado', 404)

    return this.reporteRepo.update(input.reporteId, {
      estado: input.estado,
      resueltoPorId: input.adminId,
      notasAdmin: input.notasAdmin,
    })
  }
}
