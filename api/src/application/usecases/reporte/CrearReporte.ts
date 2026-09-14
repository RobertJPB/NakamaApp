import { IUseCase } from '../../interfaces/IUseCase'
import { IReporteRepository } from '../../../domain/repositories/IReporteRepository'
import { AppError } from '../../../presentation/middlewares/error.middleware'

export interface CrearReporteDTO {
  reportadorId: string
  reportadoId?: string
  tipoContenido: string
  contenidoId?: string
  motivo: string
  descripcion?: string
}

export class CrearReporte implements IUseCase<CrearReporteDTO, any> {
  constructor(private readonly reporteRepo: IReporteRepository) {}

  async execute(input: CrearReporteDTO) {
    if (!input.motivo) throw new AppError('El motivo es obligatorio', 400)
    if (!input.tipoContenido) throw new AppError('El tipo de contenido es obligatorio', 400)

    return this.reporteRepo.create(input)
  }
}
