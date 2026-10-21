import { describe, it, expect, vi, beforeEach } from 'vitest'
import { EventEmitter } from 'events'
import { Request, Response } from 'express'
import { createConcurrencyLimiter } from '../../presentation/middlewares/concurrencyLimiter'

interface MockResponse extends EventEmitter {
  statusCode: number
  headers: Record<string, string>
  body: unknown
  status: (code: number) => this
  json: (data: unknown) => this
  setHeader: (name: string, val: string) => this
}

function createMockReqRes() {
  const reqEmitter = new EventEmitter()
  Object.defineProperty(reqEmitter, 'path', { value: '/api/feed', writable: true })
  const req = reqEmitter as unknown as Request

  const resEmitter = new EventEmitter() as MockResponse
  resEmitter.statusCode = 200
  resEmitter.headers = {}
  resEmitter.body = undefined
  resEmitter.status = function (code: number) {
    this.statusCode = code
    return this
  }
  resEmitter.json = function (data: unknown) {
    this.body = data
    return this
  }
  resEmitter.setHeader = function (name: string, val: string) {
    this.headers[name] = val
    return this
  }
  const res = resEmitter as unknown as Response & MockResponse

  return { req, res }
}

describe('ConcurrencyLimiter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('permite peticiones concurrentes hasta el límite configurado', () => {
    const limiter = createConcurrencyLimiter({ maxConcurrent: 2 })
    const { req: req1, res: res1 } = createMockReqRes()
    const { req: req2, res: res2 } = createMockReqRes()
    const next1 = vi.fn()
    const next2 = vi.fn()

    limiter(req1, res1, next1)
    limiter(req2, res2, next2)

    expect(next1).toHaveBeenCalledTimes(1)
    expect(next2).toHaveBeenCalledTimes(1)
    expect(limiter.getActiveCount()).toBe(2)
  })

  it('evita la doble liberación cuando se disparan finish y close en la respuesta', () => {
    const limiter = createConcurrencyLimiter({ maxConcurrent: 2 })
    const { req, res } = createMockReqRes()
    const next = vi.fn()

    limiter(req, res, next)
    expect(limiter.getActiveCount()).toBe(1)

    // En Node.js Express, una respuesta exitosa dispara primero finish y luego close
    res.emit('finish')
    expect(limiter.getActiveCount()).toBe(0)

    res.emit('close')
    // El activeCount debe seguir en 0, no en -1
    expect(limiter.getActiveCount()).toBe(0)
  })

  it('simula 5 peticiones sucesivas con finish y close sin descalibrar el límite', () => {
    const limiter = createConcurrencyLimiter({ maxConcurrent: 2 })

    // Ejecutar 5 peticiones que disparan finish y close
    for (let i = 0; i < 5; i++) {
      const { req, res } = createMockReqRes()
      const next = vi.fn()
      limiter(req, res, next)
      expect(next).toHaveBeenCalledTimes(1)
      expect(limiter.getActiveCount()).toBe(1)
      res.emit('finish')
      res.emit('close')
      expect(limiter.getActiveCount()).toBe(0)
    }

    // Ahora verificar que maxConcurrent sigue respetándose estrictamente
    const r1 = createMockReqRes()
    const r2 = createMockReqRes()
    const r3 = createMockReqRes()
    const n1 = vi.fn()
    const n2 = vi.fn()
    const n3 = vi.fn()

    limiter(r1.req, r1.res, n1)
    limiter(r2.req, r2.res, n2)
    limiter(r3.req, r3.res, n3)

    expect(n1).toHaveBeenCalledTimes(1)
    expect(n2).toHaveBeenCalledTimes(1)
    // La 3ra debe estar encolada, no ejecutada
    expect(n3).not.toHaveBeenCalled()
    expect(limiter.getActiveCount()).toBe(2)
    expect(limiter.getQueueLength()).toBe(1)
  })

  it('encola peticiones cuando se alcanza maxConcurrent y las procesa al liberar', () => {
    const limiter = createConcurrencyLimiter({ maxConcurrent: 1 })
    const { req: req1, res: res1 } = createMockReqRes()
    const { req: req2, res: res2 } = createMockReqRes()
    const next1 = vi.fn()
    const next2 = vi.fn()

    limiter(req1, res1, next1)
    limiter(req2, res2, next2)

    expect(next1).toHaveBeenCalledTimes(1)
    expect(next2).not.toHaveBeenCalled()
    expect(limiter.getQueueLength()).toBe(1)

    // Liberar la primera petición
    res1.emit('finish')
    res1.emit('close')

    // La segunda petición debe haber sido despachada
    expect(next2).toHaveBeenCalledTimes(1)
    expect(limiter.getActiveCount()).toBe(1)
    expect(limiter.getQueueLength()).toBe(0)

    // Liberar la segunda petición
    res2.emit('finish')
    expect(limiter.getActiveCount()).toBe(0)
  })

  it('descarta peticiones de la cola si el cliente cierra la conexión prematuramente', () => {
    const limiter = createConcurrencyLimiter({ maxConcurrent: 1 })
    const { req: req1, res: res1 } = createMockReqRes()
    const { req: req2, res: res2 } = createMockReqRes()
    const next1 = vi.fn()
    const next2 = vi.fn()

    limiter(req1, res1, next1)
    limiter(req2, res2, next2)

    expect(limiter.getQueueLength()).toBe(1)

    // El cliente 2 aborta la conexión mientras espera en la cola
    req2.emit('close')
    expect(limiter.getQueueLength()).toBe(0)

    // Al terminar req1, req2 no debe ser ejecutado
    res1.emit('finish')
    expect(next2).not.toHaveBeenCalled()
    expect(limiter.getActiveCount()).toBe(0)
  })

  it('rechaza con 503 cuando la cola supera maxQueue (shedding de carga)', () => {
    const limiter = createConcurrencyLimiter({ maxConcurrent: 1, maxQueue: 1 })
    const r1 = createMockReqRes()
    const r2 = createMockReqRes()
    const r3 = createMockReqRes()

    limiter(r1.req, r1.res, vi.fn())
    limiter(r2.req, r2.res, vi.fn())
    limiter(r3.req, r3.res, vi.fn())

    // r1 activa, r2 encolada, r3 rechazada con 503
    expect(r3.res.statusCode).toBe(503)
    expect(r3.res.headers['Retry-After']).toBe('1')
  })

  it('rechaza con 503 tras timeout en la cola', async () => {
    vi.useFakeTimers()
    const limiter = createConcurrencyLimiter({ maxConcurrent: 1, timeoutMs: 100 })
    const r1 = createMockReqRes()
    const r2 = createMockReqRes()

    limiter(r1.req, r1.res, vi.fn())
    limiter(r2.req, r2.res, vi.fn())

    expect(limiter.getQueueLength()).toBe(1)

    // Avanzar el tiempo para disparar el timeout
    vi.advanceTimersByTime(150)

    expect(r2.res.statusCode).toBe(503)
    expect(limiter.getQueueLength()).toBe(0)
    vi.useRealTimers()
  })
})
