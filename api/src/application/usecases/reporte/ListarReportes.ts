import { IUseCase } from '../../interfaces/IUseCase'
import { IReporteRepository } from '../../../domain/repositories/IReporteRepository'
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export class ListarReportes implements IUseCase<{ estado?: string; adminId?: string }, any> {
  constructor(
    private readonly reporteRepo: IReporteRepository,
    private readonly usuarioRepo?: IUsuarioRepository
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
