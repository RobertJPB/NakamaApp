import { Reporte } from '../entities/Reporte'

export interface IReporteRepository {
  create(data: Omit<Reporte, 'id' | 'estado' | 'creadoEn' | 'actualizadoEn'>): Promise<Reporte>
  findById(id: string): Promise<Reporte | null>
  findAll(filtros?: { estado?: string }): Promise<Reporte[]>
  update(id: string, data: Partial<Reporte>): Promise<Reporte>
}
