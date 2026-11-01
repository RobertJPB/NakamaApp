import { describe, it, expect, beforeEach, vi } from 'vitest'
import { EmergencyKillSwitchService } from '../../infrastructure/services/EmergencyKillSwitchService'
import { requireFeature } from '../../presentation/middlewares/featureFlag.middleware'
import { Request, Response } from 'express'

describe('EmergencyKillSwitchService & Feature Flag Middleware', () => {
  let killSwitch: EmergencyKillSwitchService

  beforeEach(() => {
    delete process.env.KILLSWITCH_DISABLE_REGISTRO
    delete process.env.KILLSWITCH_DISABLE_RESENAS
    delete process.env.KILLSWITCH_DISABLE_COMUNIDADES
    killSwitch = new EmergencyKillSwitchService()
  })

  it('habilita todas las funciones por defecto', async () => {
    expect(await killSwitch.isFeatureEnabled('REGISTRO')).toBe(true)
    expect(await killSwitch.isFeatureEnabled('RESENAS')).toBe(true)
    expect(await killSwitch.isFeatureEnabled('COMUNIDADES')).toBe(true)
  })

  it('permite desactivar y reactivar una función en caliente', async () => {
    await killSwitch.setFeatureEnabled('REGISTRO', false)
    expect(await killSwitch.isFeatureEnabled('REGISTRO')).toBe(false)
    expect(await killSwitch.isFeatureEnabled('RESENAS')).toBe(true)

    await killSwitch.setFeatureEnabled('REGISTRO', true)
    expect(await killSwitch.isFeatureEnabled('REGISTRO')).toBe(true)
  })

  it('respeta las variables de entorno como fallback de configuración', async () => {
    process.env.KILLSWITCH_DISABLE_RESENAS = 'true'
    expect(await killSwitch.isFeatureEnabled('RESENAS')).toBe(false)
    expect(await killSwitch.isFeatureEnabled('COMUNIDADES')).toBe(true)
  })

  it('reporta el estado global de todos los interruptores', async () => {
    await killSwitch.setFeatureEnabled('COMUNIDADES', false)
    const states = await killSwitch.getAllStates()

    expect(states).toEqual({
      REGISTRO: true,
      RESENAS: true,
      COMUNIDADES: false,
    })
  })

  it('escribir un flag no pisa otros flags (atomicidad por campo)', async () => {
    // Simula dos operaciones concurrentes sobre flags distintos.
    // Con el esquema de Hash Redis (HSET por campo) cada escritura es independiente.
    await killSwitch.setFeatureEnabled('RESENAS', false)
    await killSwitch.setFeatureEnabled('COMUNIDADES', false)

    // REGISTRO nunca fue tocado → debe seguir habilitado
    expect(await killSwitch.isFeatureEnabled('REGISTRO')).toBe(true)
    // Los flags escritos deben reflejarse correctamente
    expect(await killSwitch.isFeatureEnabled('RESENAS')).toBe(false)
    expect(await killSwitch.isFeatureEnabled('COMUNIDADES')).toBe(false)

    // Rehabilitar uno no afecta al otro
    await killSwitch.setFeatureEnabled('RESENAS', true)
    expect(await killSwitch.isFeatureEnabled('RESENAS')).toBe(true)
    expect(await killSwitch.isFeatureEnabled('COMUNIDADES')).toBe(false)
  })

  describe('requireFeature middleware', () => {
    it('permite el paso (next) cuando la función está habilitada', async () => {
      const middleware = requireFeature('RESENAS')
      const req = {} as Request
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
        setHeader: vi.fn(),
      } as unknown as Response
      const next = vi.fn()

      await middleware(req, res, next)

      expect(next).toHaveBeenCalled()
      expect(res.status).not.toHaveBeenCalled()
    })

    it('devuelve HTTP 503 cuando la función está desactivada por emergencia', async () => {
      process.env.KILLSWITCH_DISABLE_RESENAS = 'true'
      const middleware = requireFeature('RESENAS')
      const req = {} as Request
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn(),
        setHeader: vi.fn(),
      } as unknown as Response
      const next = vi.fn()

      await middleware(req, res, next)

      expect(next).not.toHaveBeenCalled()
      expect(res.status).toHaveBeenCalledWith(503)
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          feature: 'RESENAS',
          maintenance: true,
          error: expect.stringContaining('resenas'),
        })
      )
    })
  })
})
