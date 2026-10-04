export interface RecordatorioEstreno {
  id: string
  usuarioId: string
  externalId: string
  titulo: string
  imagenUrl?: string | null
  fechaEstreno?: Date | null
  notificado: boolean
  creadoEn: Date
}
