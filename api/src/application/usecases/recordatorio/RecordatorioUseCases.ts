import { IRecordatorioRepository } from '../../../domain/repositories/IRecordatorioRepository'

export class ObtenerRecordatoriosUsuario {
  constructor(private readonly recordatorioRepo: IRecordatorioRepository) {}
  async execute(usuarioId: string) {
    return this.recordatorioRepo.findActivosByUsuario(usuarioId)
  }
}

export class ToggleRecordatorio {
  constructor(private readonly recordatorioRepo: IRecordatorioRepository) {}
  async execute(
    usuarioId: string,
    dto: { externalId: string; titulo: string; imagenUrl?: string; fechaEstreno?: Date }
  ) {
    return this.recordatorioRepo.toggleRecordatorio(usuarioId, dto)
  }
}
