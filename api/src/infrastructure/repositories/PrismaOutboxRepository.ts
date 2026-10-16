import { getPrismaClient } from '../database/prisma/client'
import { IOutboxRepository } from '../../domain/repositories/IOutboxRepository'
import { OutboxEvent, OutboxEstado } from '../../domain/entities/OutboxEvent'
import { Prisma } from '@prisma/client'

export class PrismaOutboxRepository implements IOutboxRepository {
  private get db() {
    return getPrismaClient()
  }

  async create(data: {
    eventName: string
    payload: Record<string, unknown>
  }): Promise<OutboxEvent> {
    const raw = await this.db.outboxEvent.create({
      data: {
        eventName: data.eventName,
        payload: data.payload as Prisma.InputJsonValue,
        estado: 'PENDIENTE',
        intentos: 0,
      },
    })
    return this.mapear(raw)
  }

  async findPendientes(limite = 50): Promise<OutboxEvent[]> {
    const raw = await this.db.outboxEvent.findMany({
      where: {
        estado: { in: ['PENDIENTE', 'FALLIDO'] },
        intentos: { lt: 5 },
      },
      orderBy: { creadoEn: 'asc' },
      take: limite,
    })
    return raw.map((r) => this.mapear(r))
  }

  async marcarProcesado(id: string): Promise<void> {
    await this.db.outboxEvent.update({
      where: { id },
      data: {
        estado: 'PROCESADO',
        procesadoEn: new Date(),
      },
    })
  }

  async marcarFallido(id: string, error: string): Promise<void> {
    await this.db.outboxEvent.update({
      where: { id },
      data: {
        estado: 'FALLIDO',
        ultimoError: error.slice(0, 1000),
        intentos: { increment: 1 },
      },
    })
  }

  async incrementarIntento(id: string): Promise<void> {
    await this.db.outboxEvent.update({
      where: { id },
      data: {
        intentos: { increment: 1 },
      },
    })
  }

  private mapear(raw: any): OutboxEvent {
    return {
      id: raw.id,
      eventName: raw.eventName,
      payload: (raw.payload ?? {}) as Record<string, unknown>,
      estado: raw.estado as OutboxEstado,
      intentos: raw.intentos,
      ultimoError: raw.ultimoError,
      creadoEn: raw.creadoEn,
      procesadoEn: raw.procesadoEn,
    }
  }
}
