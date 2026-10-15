export type OutboxEstado = 'PENDIENTE' | 'PROCESADO' | 'FALLIDO'

export interface OutboxEvent {
  id: string
  eventName: string
  payload: Record<string, unknown>
  estado: OutboxEstado
  intentos: number
  ultimoError?: string | null
  creadoEn: Date
  procesadoEn?: Date | null
}
