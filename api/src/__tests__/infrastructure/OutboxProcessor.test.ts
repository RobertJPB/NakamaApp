import { describe, it, expect, vi, beforeEach } from 'vitest'
import { OutboxEventBus } from '../../infrastructure/events/OutboxEventBus'
import { IOutboxRepository } from '../../domain/repositories/IOutboxRepository'
import { OutboxEvent } from '../../domain/entities/OutboxEvent'
import { OutboxProcessorJob } from '../../infrastructure/jobs/OutboxProcessorJob'

describe('Transactional Outbox Pattern', () => {
  let mockOutboxRepo: IOutboxRepository
  let eventBus: OutboxEventBus
  let store: OutboxEvent[]

  beforeEach(() => {
    store = []
    mockOutboxRepo = {
      create: vi.fn().mockImplementation(async ({ eventName, payload }) => {
        const item: OutboxEvent = {
          id: `outbox-${store.length + 1}`,
          eventName,
          payload,
          estado: 'PENDIENTE',
          intentos: 0,
          creadoEn: new Date(),
        }
        store.push(item)
        return item
      }),
      findPendientes: vi.fn().mockImplementation(async () => {
        return store.filter((s) => s.estado === 'PENDIENTE' || s.estado === 'FALLIDO')
      }),
      marcarProcesado: vi.fn().mockImplementation(async (id: string) => {
        const item = store.find((s) => s.id === id)
        if (item) {
          item.estado = 'PROCESADO'
          item.procesadoEn = new Date()
        }
      }),
      marcarFallido: vi.fn().mockImplementation(async (id: string, error: string) => {
        const item = store.find((s) => s.id === id)
        if (item) {
          item.estado = 'FALLIDO'
          item.ultimoError = error
          item.intentos++
        }
      }),
      incrementarIntento: vi.fn().mockImplementation(async (id: string) => {
        const item = store.find((s) => s.id === id)
        if (item) item.intentos++
      }),
    }

    eventBus = new OutboxEventBus(mockOutboxRepo, { immediateDispatch: true })
  })

  it('guarda el evento en el outbox y lo marca PROCESADO tras ejecución exitosa', async () => {
    const handler = vi.fn().mockResolvedValue(undefined)
    eventBus.subscribe('resena.creada', handler)

    await eventBus.publish({
      eventName: 'resena.creada',
      occurredOn: new Date(),
      resenaId: 'r-1',
      usuarioId: 'u-1',
      animeId: 'a-1',
    })

    expect(mockOutboxRepo.create).toHaveBeenCalledWith({
      eventName: 'resena.creada',
      payload: expect.objectContaining({ resenaId: 'r-1', usuarioId: 'u-1' }),
    })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(mockOutboxRepo.marcarProcesado).toHaveBeenCalledWith('outbox-1')
    expect(store[0].estado).toBe('PROCESADO')
  })

  it('marca el evento como FALLIDO si el despachador falla, sin lanzar excepción al llamador', async () => {
    const handler = vi.fn().mockRejectedValue(new Error('Fallo temporal de notificación'))
    eventBus.subscribe('usuario.seguido', handler)

    await expect(
      eventBus.publish({
        eventName: 'usuario.seguido',
        occurredOn: new Date(),
        seguidorId: 'u-1',
        seguidoId: 'u-2',
      })
    ).resolves.not.toThrow()

    expect(mockOutboxRepo.marcarFallido).toHaveBeenCalledWith(
      'outbox-1',
      'Fallo temporal de notificación'
    )
    expect(store[0].estado).toBe('FALLIDO')
    expect(store[0].ultimoError).toBe('Fallo temporal de notificación')
  })

  it('processPendingEvents reintenta y procesa eventos pendientes o fallidos acumulados', async () => {
    // Evento previo que quedó fallido
    store.push({
      id: 'outbox-legacy-1',
      eventName: 'notificacion.reintento',
      payload: { test: true },
      estado: 'FALLIDO',
      intentos: 1,
      creadoEn: new Date(),
    })

    const handler = vi.fn().mockResolvedValue(undefined)
    eventBus.subscribe('notificacion.reintento', handler)

    const resultado = await eventBus.processPendingEvents(10)

    expect(resultado.procesados).toBe(1)
    expect(resultado.fallidos).toBe(0)
    expect(handler).toHaveBeenCalledTimes(1)
    expect(store[0].estado).toBe('PROCESADO')
  })

  it('OutboxProcessorJob procesa el lote correctamente a través del job', async () => {
    store.push({
      id: 'outbox-job-1',
      eventName: 'job.event',
      payload: { data: 123 },
      estado: 'PENDIENTE',
      intentos: 0,
      creadoEn: new Date(),
    })

    const handler = vi.fn().mockResolvedValue(undefined)
    eventBus.subscribe('job.event', handler)

    const res = await OutboxProcessorJob.process(eventBus)
    expect(res.procesados).toBe(1)
    expect(store[0].estado).toBe('PROCESADO')
  })
})
