import { EventEmitter } from 'events'
import { IDomainEvent, EventHandler, IEventBus } from '../../domain/events/IEventBus'
import { logger } from '../../config/logger'

export class EventEmitterEventBus implements IEventBus {
  private emitter = new EventEmitter()

  constructor() {
    this.emitter.setMaxListeners(50)
  }

  async publish<T extends IDomainEvent>(event: T): Promise<void> {
    const listeners = this.emitter.rawListeners(event.eventName)
    for (const listener of listeners) {
      try {
        const res = (listener as EventHandler<T>)(event)
        if (res instanceof Promise) {
          await res
        }
      } catch (err) {
        logger.error(
          { err, eventName: event.eventName },
          '[EventBus] Error ejecutando manejador de evento'
        )
      }
    }
  }

  subscribe<T extends IDomainEvent>(eventName: string, handler: EventHandler<T>): void {
    this.emitter.on(eventName, handler)
  }
}
