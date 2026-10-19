import { IPlantillaRepository } from '../../../domain/repositories/IPlantillaRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export class ListarPlantillas {
  constructor(private readonly plantillaRepo: IPlantillaRepository) {}
  async execute() {
    return this.plantillaRepo.listar()
  }
}

export class CrearPlantilla {
  constructor(private readonly plantillaRepo: IPlantillaRepository) {}
  async execute(dto: { nombre: string; datos: unknown; usuarioId: string }) {
    if (!dto.nombre || !dto.datos) {
      throw new DomainError('Nombre y datos son requeridos', 400)
    }
    return this.plantillaRepo.crear(dto)
  }
}

export class EliminarPlantilla {
  constructor(private readonly plantillaRepo: IPlantillaRepository) {}
  async execute(id: string, usuarioId: string) {
    await this.plantillaRepo.eliminar(id, usuarioId)
  }
}
