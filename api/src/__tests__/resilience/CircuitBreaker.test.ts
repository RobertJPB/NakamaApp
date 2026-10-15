import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  CircuitBreaker,
  CircuitBreakerOpenError,
} from '../../infrastructure/resilience/CircuitBreaker'

describe('CircuitBreaker', () => {
  let breaker: CircuitBreaker

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
    breaker = new CircuitBreaker({
      name: 'TestService',
      failureThreshold: 3,
      cooldownMs: 100,
      maxRetries: 1,
      initialBackoffMs: 10,
      backoffFactor: 1.5,
    })
  })

  it('permite ejecuciones exitosas en estado CLOSED', async () => {
    const fn = vi.fn().mockResolvedValue('ok')
    const result = await breaker.execute(fn)

    expect(result).toBe('ok')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(breaker.getState()).toBe('CLOSED')
  })

  it('reintenta en caso de fallo transitorio y retorna éxito si se recupera', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error('error transitorio'))
      .mockResolvedValueOnce('recuperado')

    const result = await breaker.execute(fn)

    expect(result).toBe('recuperado')
    expect(fn).toHaveBeenCalledTimes(2)
    expect(breaker.getState()).toBe('CLOSED')
  })

  it('abre el circuito (OPEN) tras alcanzar el umbral de fallos consecutivos', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('error persistente'))

    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(fn)).rejects.toThrow('error persistente')
    }

    expect(breaker.getState()).toBe('OPEN')

    // Petición subsecuente debe fallar rápido sin invocar la acción
    const fastFailFn = vi.fn()
    await expect(breaker.execute(fastFailFn)).rejects.toThrow(CircuitBreakerOpenError)
    expect(fastFailFn).not.toHaveBeenCalled()
  })

  it('transiciona a HALF_OPEN tras expirar el cooldown y se cierra tras éxitos consecutivos', async () => {
    const failFn = vi.fn().mockRejectedValue(new Error('fail'))
    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(failFn)).rejects.toThrow('fail')
    }
    expect(breaker.getState()).toBe('OPEN')

    // Esperar a que pase el cooldownMs (100ms)
    await new Promise((r) => setTimeout(r, 120))
    expect(breaker.getState()).toBe('HALF_OPEN')

    // En HALF_OPEN, si las ejecuciones son exitosas, vuelve a CLOSED
    const okFn = vi.fn().mockResolvedValue('recovered')
    await breaker.execute(okFn)
    await breaker.execute(okFn)

    expect(breaker.getState()).toBe('CLOSED')
  })

  it('en HALF_OPEN, un nuevo fallo reabre el circuito a OPEN inmediatamente', async () => {
    const failFn = vi.fn().mockRejectedValue(new Error('fail'))
    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(failFn)).rejects.toThrow('fail')
    }
    expect(breaker.getState()).toBe('OPEN')

    await new Promise((r) => setTimeout(r, 120))
    expect(breaker.getState()).toBe('HALF_OPEN')

    await expect(breaker.execute(failFn)).rejects.toThrow('fail')
    expect(breaker.getState()).toBe('OPEN')
  })

  it('reset() restaura el estado a CLOSED inmediatamente', async () => {
    const failFn = vi.fn().mockRejectedValue(new Error('fail'))
    for (let i = 0; i < 3; i++) {
      await expect(breaker.execute(failFn)).rejects.toThrow('fail')
    }
    expect(breaker.getState()).toBe('OPEN')

    breaker.reset()
    expect(breaker.getState()).toBe('CLOSED')
  })
})
