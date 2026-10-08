export interface Suscripcion {
  id: string
  usuarioId: string
  proveedor: string
  estado: string
  plan: string
  renovacionAutomatica: boolean
  fechaInicio: Date
  fechaFin?: Date
  externalCustomerId?: string
  externalSubscriptionId?: string
  creadoEn: Date
  actualizadoEn: Date
}
