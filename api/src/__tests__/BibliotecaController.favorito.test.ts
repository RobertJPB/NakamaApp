import { describe, it, expect, vi } from 'vitest'
import type { Response, NextFunction } from 'express'
import { BibliotecaController } from '../presentation/controllers/BibliotecaController'
import type { AuthRequest } from '../infrastructure/auth/SupabaseAuthMiddleware'

// La ficha del anime manda el externalId de MAL; la lista guarda el id interno (uuid)
const UUID = '3f2a9c1e-1111-4222-8333-944455556666'

const crear = () => {
  const toggle = { execute: vi.fn().mockResolvedValue({ esFavorito: false, mensaje: 'Eliminado de favoritos' }) }
  const detalle = { execute: vi.fn().mockResolvedValue({ anime: { id: UUID } }) }
  const ctrl = new BibliotecaController(
    {} as never,
    toggle as never,
    {} as never,
    {} as never,
    {} as never,
    detalle as never
  )
  const res = { json: vi.fn(), status: vi.fn().mockReturnThis() } as unknown as Response
  const next = vi.fn() as NextFunction
  return { ctrl, toggle, detalle, res, next }
}

describe('BibliotecaController.toggleFavorito', () => {
  it('traduce el externalId al id interno antes de cambiar el favorito', async () => {
    const { ctrl, toggle, detalle, res, next } = crear()
    await ctrl.toggleFavorito({ userId: 'u1', params: { animeId: '2001' } } as unknown as AuthRequest, res, next)
    expect(detalle.execute).toHaveBeenCalledWith('2001')
    expect(toggle.execute).toHaveBeenCalledWith(UUID, 'u1')
    expect(res.json).toHaveBeenCalledWith({ esFavorito: false, mensaje: 'Eliminado de favoritos' })
    expect(next).not.toHaveBeenCalled()
  })

  it('si ya llega el id interno lo usa tal cual', async () => {
    const { ctrl, toggle, detalle, res, next } = crear()
    await ctrl.toggleFavorito({ userId: 'u1', params: { animeId: UUID } } as unknown as AuthRequest, res, next)
    expect(detalle.execute).not.toHaveBeenCalled()
    expect(toggle.execute).toHaveBeenCalledWith(UUID, 'u1')
  })
})
