import { IUseCase } from '../../interfaces/IUseCase'
import { IReporteRepository } from '../../../domain/repositories/IReporteRepository'

export class ListarReportes implements IUseCase<{ estado?: string }, any> {
  constructor(private readonly reporteRepo: IReporteRepository) {}

  async execute(input: { estado?: string }) {
    return this.reporteRepo.findAll(input)
  }
}
