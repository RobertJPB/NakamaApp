import { OutboxEvent } from '../entities/OutboxEvent'

export interface IOutboxRepository {
  create(data: { eventName: string; payload: Record<string, unknown> }): Promise<OutboxEvent>
  findPendientes(limite?: number): Promise<OutboxEvent[]>
  marcarProcesado(id: string): Promise<void>
  marcarFallido(id: string, error: string): Promise<void>
  incrementarIntento(id: string): Promise<void>
}
