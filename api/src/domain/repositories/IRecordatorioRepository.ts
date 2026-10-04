import { RecordatorioEstreno } from '../entities/RecordatorioEstreno'

export interface IRecordatorioRepository {
  findActivosByUsuario(usuarioId: string): Promise<RecordatorioEstreno[]>
  toggleRecordatorio(
    usuarioId: string,
    data: { externalId: string; titulo: string; imagenUrl?: string; fechaEstreno?: Date }
  ): Promise<{ activo: boolean }>
  findPendientesDeNotificar(hastaFecha: Date): Promise<RecordatorioEstreno[]>
  marcarNotificados(ids: string[]): Promise<void>
}
