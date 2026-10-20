import { describe, it, expect } from 'vitest'
import { ReporteEntity } from '../ReporteEntity'
import { DomainError } from '../../errors/DomainError'
import { Reporte } from '../Reporte'

const REPORTE_BASE: Reporte = {
  id: 'rep-1',
  reportadorId: 'u-1',
  tipoContenido: 'publicacion',
  contenidoId: 'pub-1',
  motivo: 'Contenido inapropiado',
  estado: 'PENDIENTE',
  creadoEn: new Date(),
  actualizadoEn: new Date(),
}

describe('ReporteEntity', () => {
  // ── Estado inicial ──────────────────────────────────────────────────────

  it('inicia como PENDIENTE y no está cerrado', () => {
    const r = new ReporteEntity(REPORTE_BASE)
    expect(r.esPendiente()).toBe(true)
    expect(r.estaCerrado()).toBe(false)
  })

  // ── resolver ────────────────────────────────────────────────────────────

  it('resolver → un ADMIN puede resolver un reporte pendiente', () => {
    const r = new ReporteEntity(REPORTE_BASE)
    r.resolver('admin-1', 'ADMIN', 'Contenido eliminado')

    expect(r.estado).toBe('RESUELTO')
    expect(r.resueltoPorId).toBe('admin-1')
    expect(r.notasAdmin).toBe('Contenido eliminado')
    expect(r.estaResuelto()).toBe(true)
    expect(r.estaCerrado()).toBe(true)
  })

  it('resolver → un MOD puede resolver un reporte', () => {
    const r = new ReporteEntity(REPORTE_BASE)
    r.resolver('mod-1', 'MOD')
    expect(r.estaResuelto()).toBe(true)
  })

  it('resolver → lanza DomainError si no tiene permisos (USER)', () => {
    const r = new ReporteEntity(REPORTE_BASE)
    expect(() => r.resolver('u-2', 'USER')).toThrow(DomainError)
  })

  it('resolver → lanza DomainError si ya estaba resuelto', () => {
    const r = new ReporteEntity({ ...REPORTE_BASE, estado: 'RESUELTO' })
    expect(() => r.resolver('admin-1', 'ADMIN')).toThrow(DomainError)
  })

  it('resolver → lanza DomainError si ya estaba rechazado', () => {
    const r = new ReporteEntity({ ...REPORTE_BASE, estado: 'RECHAZADO' })
    expect(() => r.resolver('admin-1', 'ADMIN')).toThrow(DomainError)
  })

  // ── rechazar ────────────────────────────────────────────────────────────

  it('rechazar → un ADMIN puede rechazar un reporte pendiente', () => {
    const r = new ReporteEntity(REPORTE_BASE)
    r.rechazar('admin-1', 'ADMIN', 'No infringe las normas')

    expect(r.estado).toBe('RECHAZADO')
    expect(r.estaRechazado()).toBe(true)
    expect(r.notasAdmin).toBe('No infringe las normas')
  })

  it('rechazar → lanza DomainError si ya estaba resuelto', () => {
    const r = new ReporteEntity({ ...REPORTE_BASE, estado: 'RESUELTO' })
    expect(() => r.rechazar('admin-1', 'ADMIN')).toThrow(DomainError)
  })

  // ── puedeGestionarLo ────────────────────────────────────────────────────

  it('puedeGestionarLo → true para ADMIN y MOD', () => {
    const r = new ReporteEntity(REPORTE_BASE)
    expect(r.puedeGestionarLo('ADMIN')).toBe(true)
    expect(r.puedeGestionarLo('MOD')).toBe(true)
  })

  it('puedeGestionarLo → false para USER', () => {
    const r = new ReporteEntity(REPORTE_BASE)
    expect(r.puedeGestionarLo('USER')).toBe(false)
  })
})
