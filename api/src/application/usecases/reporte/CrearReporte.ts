import { IUseCase } from '../../interfaces/IUseCase'
import { IReporteRepository } from '../../../domain/repositories/IReporteRepository'
import { Reporte } from '../../../domain/entities/Reporte'
import { DomainError } from '../../../domain/errors/DomainError'

export interface CrearReporteDTO {
  reportadorId: string
  reportadoId?: string
  tipoContenido: string
  contenidoId?: string
  motivo: string
  descripcion?: string
}

export class CrearReporte implements IUseCase<CrearReporteDTO, Reporte> {
  constructor(private readonly reporteRepo: IReporteRepository) {}

  async execute(input: CrearReporteDTO) {
    if (!input.motivo) throw new DomainError('El motivo es obligatorio', 400)
    if (!input.tipoContenido) throw new DomainError('El tipo de contenido es obligatorio', 400)

    return this.reporteRepo.create(input)
  }
}
