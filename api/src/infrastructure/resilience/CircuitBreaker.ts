import { ICircuitBreaker, CircuitState } from '../../domain/resilience/ICircuitBreaker'

export class CircuitBreakerOpenError extends Error {
  constructor(serviceName: string) {
    super(`El circuit breaker para ${serviceName} está ABIERTO (servicio temporalmente degradado)`)
    this.name = 'CircuitBreakerOpenError'
  }
}

export interface CircuitBreakerOptions {
  name: string
  failureThreshold?: number // Cantidad de fallos para abrir el circuito (default: 5)
  cooldownMs?: number // Tiempo de espera antes de probar en HALF_OPEN (default: 30000)
  maxRetries?: number // Reintentos transitorios antes de registrar fallo definitivo (default: 2)
  initialBackoffMs?: number // Backoff inicial para reintentos (default: 300)
  backoffFactor?: number // Multiplicador de backoff exponencial (default: 2)
}

export { CircuitState }

export class CircuitBreaker implements ICircuitBreaker {
  readonly name: string
  private state: CircuitState = 'CLOSED'
  private failureThreshold: number
  private cooldownMs: number
  private maxRetries: number
  private initialBackoffMs: number
  private backoffFactor: number

  private failureCount = 0
  private lastFailureTime = 0
  private successCountInHalfOpen = 0

  constructor(options: CircuitBreakerOptions) {
    this.name = options.name
    this.failureThreshold = options.failureThreshold ?? 5
    this.cooldownMs = options.cooldownMs ?? 30_000
    this.maxRetries = options.maxRetries ?? 2
    this.initialBackoffMs = options.initialBackoffMs ?? 300
    this.backoffFactor = options.backoffFactor ?? 2
  }

  getState(): CircuitState {
    if (this.state === 'OPEN') {
      const now = Date.now()
      if (now - this.lastFailureTime >= this.cooldownMs) {
        this.state = 'HALF_OPEN'
        this.successCountInHalfOpen = 0
      }
    }
    return this.state
  }

  async execute<T>(action: () => Promise<T>): Promise<T> {
    const currentState = this.getState()

    if (currentState === 'OPEN') {
      throw new CircuitBreakerOpenError(this.name)
    }

    let lastError: unknown

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const result = await action()
        this.onSuccess()
        return result
      } catch (err) {
        lastError = err

        // Si estamos en HALF_OPEN o no quedan más reintentos, abortamos el bucle
        if (this.state === 'HALF_OPEN' || attempt === this.maxRetries) {
          break
        }

        // Backoff exponencial con jitter para no saturar al servicio en reintentos
        const backoff =
          this.initialBackoffMs * Math.pow(this.backoffFactor, attempt) + Math.random() * 50
        await this.sleep(backoff)
      }
    }

    this.onFailure(lastError)
    throw lastError
  }

  private onSuccess(): void {
    if (this.state === 'HALF_OPEN') {
      this.successCountInHalfOpen++
      if (this.successCountInHalfOpen >= 2) {
        this.state = 'CLOSED'
        this.failureCount = 0
        this.successCountInHalfOpen = 0
      }
    } else {
      this.failureCount = 0
    }
  }

  private onFailure(_error: unknown): void {
    this.lastFailureTime = Date.now()
    if (this.state === 'HALF_OPEN') {
      this.state = 'OPEN'
    } else {
      this.failureCount++
      if (this.failureCount >= this.failureThreshold) {
        this.state = 'OPEN'
      }
    }
  }

  reset(): void {
    this.state = 'CLOSED'
    this.failureCount = 0
    this.lastFailureTime = 0
    this.successCountInHalfOpen = 0
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }
}

// Instancias configuradas para servicios externos críticos
export const kitsuBreaker = new CircuitBreaker({
  name: 'Kitsu API',
  failureThreshold: 5,
  cooldownMs: 30_000,
  maxRetries: 2,
})

export const jikanBreaker = new CircuitBreaker({
  name: 'Jikan API',
  failureThreshold: 4,
  cooldownMs: 25_000,
  maxRetries: 2,
})

export const myMemoryBreaker = new CircuitBreaker({
  name: 'MyMemory API',
  failureThreshold: 3,
  cooldownMs: 20_000,
  maxRetries: 1,
})
