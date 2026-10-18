import { getPrismaClient } from '../database/prisma/client'
import { IOutboxRepository } from '../../domain/repositories/IOutboxRepository'
import { OutboxEvent, OutboxEstado } from '../../domain/entities/OutboxEvent'
import { Prisma } from '@prisma/client'
import { logger } from '../../config/logger'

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

  /**
   * Bloquea y reclama atómicamente filas pendientes con FOR UPDATE SKIP LOCKED.
   * Evita que múltiples instancias o el despacho diferido procesen el mismo evento a la vez.
   */
  async claimPendientes(limite = 50): Promise<OutboxEvent[]> {
    const rows = await this.db.$queryRawUnsafe<any[]>(
      `UPDATE "sistema"."outbox_events"
       SET "estado" = 'EN_PROCESO'
       WHERE "id" IN (
         SELECT "id"
         FROM "sistema"."outbox_events"
         WHERE ("estado" IN ('PENDIENTE', 'FALLIDO') OR ("estado" = 'EN_PROCESO' AND "creado_en" < NOW() - INTERVAL '5 minutes'))
           AND "intentos" < 5
         ORDER BY "creado_en" ASC
         LIMIT $1
         FOR UPDATE SKIP LOCKED
       )
       RETURNING "id", "event_name", "payload", "estado", "intentos", "ultimo_error", "creado_en", "procesado_en";`,
      limite
    )
    return rows.map((r) => this.mapearRaw(r))
  }

  /**
   * Reclama atómicamente un evento específico por ID usando FOR UPDATE SKIP LOCKED.
   * Si ya fue tomado por el cron u otro worker, devuelve null para evitar duplicidad.
   */
  async claimById(id: string): Promise<OutboxEvent | null> {
    const rows = await this.db.$queryRawUnsafe<any[]>(
      `UPDATE "sistema"."outbox_events"
       SET "estado" = 'EN_PROCESO'
       WHERE "id" IN (
         SELECT "id"
         FROM "sistema"."outbox_events"
         WHERE "id" = $1
           AND ("estado" IN ('PENDIENTE', 'FALLIDO') OR ("estado" = 'EN_PROCESO' AND "creado_en" < NOW() - INTERVAL '5 minutes'))
           AND "intentos" < 5
         FOR UPDATE SKIP LOCKED
       )
       RETURNING "id", "event_name", "payload", "estado", "intentos", "ultimo_error", "creado_en", "procesado_en";`,
      id
    )
    if (rows.length === 0) return null
    return this.mapearRaw(rows[0])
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

  async marcarFallido(id: string, error: string): Promise<OutboxEvent> {
    const raw = await this.db.outboxEvent.update({
      where: { id },
      data: {
        estado: 'FALLIDO',
        ultimoError: error.slice(0, 1000),
        intentos: { increment: 1 },
      },
    })
    const event = this.mapear(raw)
    if (event.intentos >= 5) {
      logger.error(
        {
          outboxId: event.id,
          eventName: event.eventName,
          intentos: event.intentos,
          ultimoError: event.ultimoError,
          payload: event.payload,
        },
        '🚨 [Outbox] ALERTA CRÍTICA: Evento en outbox agotó el límite de reintentos (5/5) y ha quedado FALLIDO definitivamente'
      )
    }
    return event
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

  private mapearRaw(raw: any): OutboxEvent {
    return {
      id: raw.id,
      eventName: raw.event_name ?? raw.eventName,
      payload: (raw.payload ?? {}) as Record<string, unknown>,
      estado: raw.estado as OutboxEstado,
      intentos: raw.intentos,
      ultimoError: raw.ultimo_error ?? raw.ultimoError,
      creadoEn: raw.creado_en ? new Date(raw.creado_en) : raw.creadoEn,
      procesadoEn: raw.procesado_en ? new Date(raw.procesado_en) : raw.procesadoEn,
    }
  }
}
