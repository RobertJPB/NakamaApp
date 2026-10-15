export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN'

export interface ICircuitBreaker {
  readonly name: string
  getState(): CircuitState
  execute<T>(action: () => Promise<T>): Promise<T>
  reset(): void
}
