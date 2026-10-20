import { describe, it, expect } from 'vitest'
import { SuscripcionEntity } from '../SuscripcionEntity'
import { DomainError } from '../../errors/DomainError'
import { Suscripcion } from '../Suscripcion'

const SUSCRIPCION_BASE: Suscripcion = {
  id: 'sus-1',
  usuarioId: 'u-1',
  proveedor: 'stripe',
  estado: 'activa',
  plan: 'plus',
  renovacionAutomatica: true,
  fechaInicio: new Date('2026-01-01'),
  fechaFin: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // +30 días
  creadoEn: new Date('2026-01-01'),
  actualizadoEn: new Date('2026-01-01'),
}

describe('SuscripcionEntity', () => {
  // ── estaActiva ──────────────────────────────────────────────────────────

  it('estaActiva → true cuando estado es activa y no ha vencido', () => {
    const s = new SuscripcionEntity(SUSCRIPCION_BASE)
    expect(s.estaActiva()).toBe(true)
  })

  it('estaActiva → false cuando estado no es activa', () => {
    const s = new SuscripcionEntity({ ...SUSCRIPCION_BASE, estado: 'cancelada' })
    expect(s.estaActiva()).toBe(false)
  })

  it('estaActiva → false cuando fechaFin está en el pasado', () => {
    const s = new SuscripcionEntity({
      ...SUSCRIPCION_BASE,
      fechaFin: new Date('2020-01-01'),
    })
    expect(s.estaActiva()).toBe(false)
  })

  // ── tieneAccesoPremium ──────────────────────────────────────────────────

  it('tieneAccesoPremium → true cuando activa', () => {
    const s = new SuscripcionEntity(SUSCRIPCION_BASE)
    expect(s.tieneAccesoPremium()).toBe(true)
  })

  it('tieneAccesoPremium → true cuando cancelada pero con fechaFin futura', () => {
    const s = new SuscripcionEntity({ ...SUSCRIPCION_BASE, estado: 'cancelada' })
    expect(s.tieneAccesoPremium()).toBe(true)
  })

  it('tieneAccesoPremium → false cuando cancelada y vencida', () => {
    const s = new SuscripcionEntity({
      ...SUSCRIPCION_BASE,
      estado: 'cancelada',
      fechaFin: new Date('2020-01-01'),
    })
    expect(s.tieneAccesoPremium()).toBe(false)
  })

  // ── cancelar ────────────────────────────────────────────────────────────

  it('cancelar → cambia estado a cancelada y desactiva renovación', () => {
    const s = new SuscripcionEntity(SUSCRIPCION_BASE)
    s.cancelar()
    expect(s.estado).toBe('cancelada')
    expect(s.renovacionAutomatica).toBe(false)
  })

  it('cancelar → lanza DomainError si ya está cancelada', () => {
    const s = new SuscripcionEntity({ ...SUSCRIPCION_BASE, estado: 'cancelada' })
    expect(() => s.cancelar()).toThrow(DomainError)
  })

  it('cancelar → lanza DomainError si ya está vencida', () => {
    const s = new SuscripcionEntity({ ...SUSCRIPCION_BASE, estado: 'vencida' })
    expect(() => s.cancelar()).toThrow(DomainError)
  })

  // ── renovar ─────────────────────────────────────────────────────────────

  it('renovar → actualiza fechaFin con una fecha futura', () => {
    const s = new SuscripcionEntity(SUSCRIPCION_BASE)
    const nuevaFecha = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
    s.renovar(nuevaFecha)
    expect(s.fechaFin).toEqual(nuevaFecha)
    expect(s.estado).toBe('activa')
  })

  it('renovar → lanza DomainError si renovacionAutomatica está en false', () => {
    const s = new SuscripcionEntity({ ...SUSCRIPCION_BASE, renovacionAutomatica: false })
    const nuevaFecha = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
    expect(() => s.renovar(nuevaFecha)).toThrow(DomainError)
  })

  it('renovar → lanza DomainError si la nueva fechaFin es pasada', () => {
    const s = new SuscripcionEntity(SUSCRIPCION_BASE)
    expect(() => s.renovar(new Date('2020-01-01'))).toThrow(DomainError)
  })

  // ── activar ─────────────────────────────────────────────────────────────

  it('activar → cambia estado a activa desde inactiva', () => {
    const s = new SuscripcionEntity({ ...SUSCRIPCION_BASE, estado: 'inactiva' })
    s.activar()
    expect(s.estado).toBe('activa')
    expect(s.renovacionAutomatica).toBe(true)
  })

  // ── puedeRenovar ────────────────────────────────────────────────────────

  it('puedeRenovar → true cuando activa y renovacionAutomatica=true', () => {
    const s = new SuscripcionEntity(SUSCRIPCION_BASE)
    expect(s.puedeRenovar()).toBe(true)
  })

  it('puedeRenovar → false cuando cancelada', () => {
    const s = new SuscripcionEntity({ ...SUSCRIPCION_BASE, estado: 'cancelada' })
    expect(s.puedeRenovar()).toBe(false)
  })
})
