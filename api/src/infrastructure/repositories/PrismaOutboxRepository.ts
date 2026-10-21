import { getPrismaClient } from '../database/prisma/client'
import { IOutboxRepository } from '../../domain/repositories/IOutboxRepository'
import { OutboxEvent, OutboxEstado } from '../../domain/entities/OutboxEvent'
import { Prisma, OutboxEvent as PrismaOutboxModel } from '@prisma/client'
import { logger } from '../../config/logger'
import { env } from '../../config/env'
import * as Sentry from '@sentry/node'

interface OutboxRawRow {
  id: string
  event_name?: string
  eventName?: string
  payload?: unknown
  estado: string
  intentos: number
  ultimo_error?: string | null
  ultimoError?: string | null
  reclamado_en?: string | Date | null
  reclamadoEn?: Date | null
  creado_en?: string | Date
  creadoEn?: Date
  procesado_en?: string | Date | null
  procesadoEn?: Date | null
}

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
   * La expiración de reclamos se basa en `COALESCE(reclamado_en, creado_en)`,
   * asegurando compatibilidad con filas históricas donde reclamado_en era NULL.
   * Si un reclamo venció en 'EN_PROCESO' (el worker murió o fue abortado), se incrementa
   * 'intentos' atómicamente para evitar bucles infinitos de reprocesamiento zombie.
   */
  async claimPendientes(limite = 50): Promise<OutboxEvent[]> {
    const rows = await this.db.$queryRawUnsafe<OutboxRawRow[]>(
      `UPDATE "sistema"."outbox_events"
       SET "estado" = 'EN_PROCESO',
           "reclamado_en" = NOW(),
           "intentos" = CASE WHEN "estado" = 'EN_PROCESO' THEN "intentos" + 1 ELSE "intentos" END
       WHERE "id" IN (
         SELECT "id"
         FROM "sistema"."outbox_events"
         WHERE ("estado" IN ('PENDIENTE', 'FALLIDO') 
            OR ("estado" = 'EN_PROCESO' AND COALESCE("reclamado_en", "creado_en") < NOW() - INTERVAL '5 minutes'))
           AND "intentos" < 5
         ORDER BY "creado_en" ASC
         LIMIT $1
         FOR UPDATE SKIP LOCKED
       )
       RETURNING "id", "event_name", "payload", "estado", "intentos", "ultimo_error", "reclamado_en", "creado_en", "procesado_en";`,
      limite
    )
    return rows.map((r) => this.mapearRaw(r))
  }

  /**
   * Reclama atómicamente un evento específico por ID usando FOR UPDATE SKIP LOCKED.
   * Si ya fue tomado por el cron u otro worker, devuelve null para evitar duplicidad.
   * Si estaba EN_PROCESO vencido, incrementa intentos atómicamente.
   */
  async claimById(id: string): Promise<OutboxEvent | null> {
    const rows = await this.db.$queryRawUnsafe<OutboxRawRow[]>(
      `UPDATE "sistema"."outbox_events"
       SET "estado" = 'EN_PROCESO',
           "reclamado_en" = NOW(),
           "intentos" = CASE WHEN "estado" = 'EN_PROCESO' THEN "intentos" + 1 ELSE "intentos" END
       WHERE "id" IN (
         SELECT "id"
         FROM "sistema"."outbox_events"
         WHERE "id" = $1
           AND ("estado" IN ('PENDIENTE', 'FALLIDO') 
            OR ("estado" = 'EN_PROCESO' AND COALESCE("reclamado_en", "creado_en") < NOW() - INTERVAL '5 minutes'))
           AND "intentos" < 5
         FOR UPDATE SKIP LOCKED
       )
       RETURNING "id", "event_name", "payload", "estado", "intentos", "ultimo_error", "reclamado_en", "creado_en", "procesado_en";`,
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
      // 1. Log estructurado crítico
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

      // 2. Notificación en canal real (Sentry)
      if (env.SENTRY_DSN) {
        Sentry.captureMessage(
          `[Outbox Alert] Evento "${event.eventName}" agotó 5 reintentos y ha fallado definitivamente`,
          {
            level: 'fatal',
            tags: {
              outboxId: event.id,
              eventName: event.eventName,
            },
            extra: {
              intentos: event.intentos,
              ultimoError: event.ultimoError,
              payload: event.payload,
            },
          }
        )
      }

      // 3. Notificación a webhook externo (Slack/Discord/PagerDuty) si está configurado
      if (env.ALERT_WEBHOOK_URL) {
        fetch(env.ALERT_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `🚨 *[Nakama Outbox Alert]* Evento \`${event.eventName}\` (${event.id}) agotó 5 intentos y quedó FALLIDO definitivamente.\n*Error:* ${event.ultimoError}\n*Detalles:* \`\`\`json\n${JSON.stringify(event.payload, null, 2).slice(0, 500)}\n\`\`\``,
          }),
        }).catch((webhookErr) => {
          logger.warn(
            { err: webhookErr },
            '[Outbox] Error enviando notificación al webhook de alertas'
          )
        })
      }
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

  private mapear(raw: PrismaOutboxModel): OutboxEvent {
    return {
      id: raw.id,
      eventName: raw.eventName,
      payload: (raw.payload ?? {}) as Record<string, unknown>,
      estado: raw.estado as OutboxEstado,
      intentos: raw.intentos,
      ultimoError: raw.ultimoError,
      reclamadoEn: raw.reclamadoEn,
      creadoEn: raw.creadoEn,
      procesadoEn: raw.procesadoEn,
    }
  }

  private mapearRaw(raw: OutboxRawRow): OutboxEvent {
    return {
      id: raw.id,
      eventName: raw.event_name ?? raw.eventName ?? '',
      payload: (raw.payload ?? {}) as Record<string, unknown>,
      estado: raw.estado as OutboxEstado,
      intentos: raw.intentos,
      ultimoError: raw.ultimo_error ?? raw.ultimoError ?? null,
      reclamadoEn: raw.reclamado_en ? new Date(raw.reclamado_en) : (raw.reclamadoEn ?? null),
      creadoEn: raw.creado_en ? new Date(raw.creado_en) : (raw.creadoEn ?? new Date()),
      procesadoEn: raw.procesado_en ? new Date(raw.procesado_en) : (raw.procesadoEn ?? null),
    }
  }
}
