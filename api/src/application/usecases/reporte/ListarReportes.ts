import { IUseCase } from '../../interfaces/IUseCase'
import { IReporteRepository } from '../../../domain/repositories/IReporteRepository'
import { Reporte } from '../../../domain/entities/Reporte'
import { IUsuarioCrudRepository } from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export class ListarReportes implements IUseCase<{ estado?: string; adminId?: string }, Reporte[]> {
  constructor(
    private readonly reporteRepo: IReporteRepository,
    private readonly usuarioRepo?: IUsuarioCrudRepository
  ) {}

  async execute(input: { estado?: string; adminId?: string }) {
    if (input.adminId && this.usuarioRepo) {
      const admin = await this.usuarioRepo.findById(input.adminId)
      if (!admin || (admin.role !== 'ADMIN' && admin.role !== 'MOD')) {
        throw new DomainError('Acceso denegado', 403)
      }
    }
    return this.reporteRepo.findAll({ estado: input.estado })
  }
}
