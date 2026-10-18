import { OutboxEvent } from '../entities/OutboxEvent'

export interface IOutboxRepository {
  create(data: { eventName: string; payload: Record<string, unknown> }): Promise<OutboxEvent>
  findPendientes(limite?: number): Promise<OutboxEvent[]>
  claimPendientes(limite?: number): Promise<OutboxEvent[]>
  claimById(id: string): Promise<OutboxEvent | null>
  marcarProcesado(id: string): Promise<void>
  marcarFallido(id: string, error: string): Promise<OutboxEvent>
  incrementarIntento(id: string): Promise<void>
}
