export interface IDomainEvent {
  eventName: string
  occurredOn: Date
}

export type EventHandler<T extends IDomainEvent = IDomainEvent> = (event: T) => Promise<void> | void

export interface IEventBus {
  publish<T extends IDomainEvent>(event: T): Promise<void>
  subscribe<T extends IDomainEvent>(eventName: string, handler: EventHandler<T>): void
}
