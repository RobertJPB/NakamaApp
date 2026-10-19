import { describe, it, expect, vi, beforeEach } from 'vitest'
import { calentarCaches } from '../../infrastructure/cache/warmup'
import { container } from '../../infrastructure/container'
import { env } from '../../config/env'

describe('Warmup - Plan de Calentamiento de Caché en Frío', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('ejecuta el precalentamiento llamando a ranking, populares y reseñas recientes', async () => {
    const spyRanking = vi.spyOn(container.obtenerRanking, 'execute').mockResolvedValue([] as any)
    const spyPopulares = vi
      .spyOn(container.obtenerAnimesPopulares, 'execute')
      .mockResolvedValue([] as any)
    const spyRecientes = vi
      .spyOn(container.obtenerResenasRecientes, 'execute')
      .mockResolvedValue([] as any)

    await calentarCaches()

    expect(spyRanking).toHaveBeenCalledWith({ tipo: 'global', limit: 50 })
    expect(spyPopulares).toHaveBeenCalledWith(1, 22)
    expect(spyRecientes).toHaveBeenCalledWith(20)
  })

  it('tolera fallos individuales en tareas sin lanzar excepción (Promise.allSettled)', async () => {
    vi.spyOn(container.obtenerRanking, 'execute').mockRejectedValue(
      new Error('Fallo simulado ranking')
    )
    vi.spyOn(container.obtenerAnimesPopulares, 'execute').mockResolvedValue([] as any)
    vi.spyOn(container.obtenerResenasRecientes, 'execute').mockResolvedValue([] as any)

    // No debe lanzar excepción
    await expect(calentarCaches()).resolves.toBeUndefined()
  })

  it('omite el calentamiento si DISABLE_CACHE está activo', async () => {
    const originalDisableCache = env.DISABLE_CACHE
    try {
      ;(env as any).DISABLE_CACHE = true

      const spyRanking = vi.spyOn(container.obtenerRanking, 'execute')
      await calentarCaches()

      expect(spyRanking).not.toHaveBeenCalled()
    } finally {
      ;(env as any).DISABLE_CACHE = originalDisableCache
    }
  })
})
