export interface IDomainEvent {
  eventName: string
  occurredOn: Date
}

export type EventHandler<T extends IDomainEvent = IDomainEvent> = (event: T) => Promise<void> | void

export interface IEventBus {
  publish<T extends IDomainEvent>(event: T): Promise<void>
  subscribe<T extends IDomainEvent>(eventName: string, handler: EventHandler<T>): void
}

/**
 * Bus con encolado diferido: `enqueue` solo persiste (participa en la transacción activa) y
 * `dispatchDeferred` ejecuta los handlers fuera de la petición HTTP, marcando el resultado en el outbox.
 */
export interface IDeferredEventBus extends IEventBus {
  enqueue<T extends IDomainEvent>(event: T): Promise<string>
  dispatchDeferred<T extends IDomainEvent>(outboxId: string, event: T): void
}
