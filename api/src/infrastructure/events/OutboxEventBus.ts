import { EventEmitter } from 'events'
import { IDomainEvent, EventHandler, IDeferredEventBus } from '../../domain/events/IEventBus'
import { IOutboxRepository } from '../../domain/repositories/IOutboxRepository'
import { logger } from '../../config/logger'

export class OutboxEventBus implements IDeferredEventBus {
  private emitter = new EventEmitter()

  constructor(
    private readonly outboxRepo: IOutboxRepository,
    private readonly options: { immediateDispatch?: boolean } = { immediateDispatch: true }
  ) {
    this.emitter.setMaxListeners(50)
  }

  subscribe<T extends IDomainEvent>(eventName: string, handler: EventHandler<T>): void {
    this.emitter.on(eventName, handler)
  }

  /** Persiste el evento en el outbox sin despacharlo (usa la transacción activa, si existe). */
  async enqueue<T extends IDomainEvent>(event: T): Promise<string> {
    const payload = { ...(event as Record<string, unknown>) }
    delete payload.eventName
    const entry = await this.outboxRepo.create({ eventName: event.eventName, payload })
    return entry.id
  }

  /**
   * Despacha a los handlers fuera de la petición actual (no bloquea al llamador). Si falla, el evento
   * queda FALLIDO en el outbox y OutboxProcessorJob lo reintenta.
   */
  dispatchDeferred<T extends IDomainEvent>(outboxId: string, event: T): void {
    setImmediate(() => {
      void (async () => {
        try {
          await this.dispatchToHandlers(event)
          await this.outboxRepo.marcarProcesado(outboxId)
        } catch (err: unknown) {
          const errorMsg = err instanceof Error ? err.message : String(err)
          logger.error(
            { err, outboxId, eventName: event.eventName },
            '[OutboxEventBus] Despacho diferido falló, programado para reintento'
          )
          await this.outboxRepo
            .marcarFallido(outboxId, errorMsg)
            .catch((e) => logger.error({ err: e, outboxId }, '[OutboxEventBus] No se pudo marcar fallido'))
        }
      })()
    })
  }

  async publish<T extends IDomainEvent>(event: T): Promise<void> {
    const payload = { ...(event as Record<string, unknown>) }
    delete payload.eventName

    let outboxEntry
    try {
      outboxEntry = await this.outboxRepo.create({
        eventName: event.eventName,
        payload,
      })
    } catch (err) {
      logger.error(
        { err, eventName: event.eventName },
        '[OutboxEventBus] Error persistiendo evento en outbox'
      )
      // Si la persistencia en DB falla, intentamos despacho directo como fallback de emergencia
      await this.dispatchToHandlers(event)
      return
    }

    if (this.options.immediateDispatch !== false) {
      try {
        await this.dispatchToHandlers(event)
        await this.outboxRepo.marcarProcesado(outboxEntry.id)
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err)
        logger.error(
          { err, outboxId: outboxEntry.id, eventName: event.eventName },
          '[OutboxEventBus] Despacho inmediato falló, programado para reintento'
        )
        await this.outboxRepo.marcarFallido(outboxEntry.id, errorMsg)
      }
    }
  }

  async processPendingEvents(batchSize = 25): Promise<{ procesados: number; fallidos: number }> {
    const pendientes = await this.outboxRepo.findPendientes(batchSize)
    let procesados = 0
    let fallidos = 0

    for (const record of pendientes) {
      try {
        const event: IDomainEvent = {
          eventName: record.eventName,
          occurredOn: record.creadoEn,
          ...record.payload,
        }

        await this.dispatchToHandlers(event)
        await this.outboxRepo.marcarProcesado(record.id)
        procesados++
      } catch (err: unknown) {
        fallidos++
        const errorMsg = err instanceof Error ? err.message : String(err)
        logger.warn(
          { err, outboxId: record.id, intento: record.intentos + 1 },
          '[OutboxEventBus] Reintento de evento en outbox falló'
        )
        await this.outboxRepo.marcarFallido(record.id, errorMsg)
      }
    }

    return { procesados, fallidos }
  }

  private async dispatchToHandlers<T extends IDomainEvent>(event: T): Promise<void> {
    const listeners = this.emitter.rawListeners(event.eventName)
    for (const listener of listeners) {
      const res = (listener as EventHandler<T>)(event)
      if (res instanceof Promise) {
        await res
      }
    }
  }
}
