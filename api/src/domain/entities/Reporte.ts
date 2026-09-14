export interface Reporte {
  id: string
  reportadorId: string
  reportadoId?: string
  tipoContenido: string
  contenidoId?: string
  motivo: string
  descripcion?: string
  estado: 'PENDIENTE' | 'RESUELTO' | 'RECHAZADO'
  resueltoPorId?: string
  notasAdmin?: string
  creadoEn: Date
  actualizadoEn: Date
}
