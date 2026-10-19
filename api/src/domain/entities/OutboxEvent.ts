export type OutboxEstado = 'PENDIENTE' | 'EN_PROCESO' | 'PROCESADO' | 'FALLIDO'

export interface OutboxEvent {
  id: string
  eventName: string
  payload: Record<string, unknown>
  estado: OutboxEstado
  intentos: number
  ultimoError?: string | null
  reclamadoEn?: Date | null
  creadoEn: Date
  procesadoEn?: Date | null
}
