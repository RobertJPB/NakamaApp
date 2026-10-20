import { IUseCase } from '../../interfaces/IUseCase'
import { IReporteRepository } from '../../../domain/repositories/IReporteRepository'
import { Reporte } from '../../../domain/entities/Reporte'
import { ReporteEntity } from '../../../domain/entities/ReporteEntity'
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
    if (!admin || !ReporteEntity.puedeGestionar(admin.role)) {
      throw new DomainError('No tienes permisos para resolver reportes', 403)
    }

    const reporteData = await this.reporteRepo.findById(input.reporteId)
    if (!reporteData) {
      throw new DomainError('Reporte no encontrado', 404)
    }

    const entidad = new ReporteEntity(reporteData)

    if (input.estado === 'RESUELTO') {
      entidad.resolver(input.adminId, admin.role, input.notasAdmin)
    } else if (input.estado === 'RECHAZADO') {
      entidad.rechazar(input.adminId, admin.role, input.notasAdmin)
    }

    return this.reporteRepo.update(input.reporteId, {
      estado: entidad.estado,
      resueltoPorId: entidad.resueltoPorId,
      notasAdmin: entidad.notasAdmin,
    })
  }
}
