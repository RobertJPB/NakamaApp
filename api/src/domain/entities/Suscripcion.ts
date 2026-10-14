export interface Suscripcion {
  id: string
  usuarioId: string
  proveedor: string
  estado: string
  plan: string
  renovacionAutomatica: boolean
  fechaInicio: Date
  fechaFin?: Date | null
  externalCustomerId?: string | null
  externalSubscriptionId?: string | null
  creadoEn: Date
  actualizadoEn: Date
}
