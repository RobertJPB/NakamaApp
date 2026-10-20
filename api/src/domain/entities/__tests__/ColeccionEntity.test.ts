import { describe, it, expect } from 'vitest'
import { ColeccionEntity } from '../ColeccionEntity'
import { DomainError } from '../../errors/DomainError'
import { Coleccion } from '../Coleccion'

const COLECCION_BASE: Coleccion = {
  id: 'col-1',
  usuarioId: 'u-1',
  titulo: 'Mis Shounen Favoritos',
  descripcion: 'Lo mejor del shounen',
  esEditorial: false,
  esPublica: true,
  totalAnimes: 5,
  creadoEn: new Date(),
  actualizadoEn: new Date(),
}

const COLECCION_EDITORIAL: Coleccion = {
  ...COLECCION_BASE,
  id: 'col-2',
  usuarioId: undefined,
  titulo: 'Top 100 Nakama',
  esEditorial: true,
}

describe('ColeccionEntity', () => {
  // ── puedeEditar ─────────────────────────────────────────────────────────

  it('puedeEditar → true para el propietario de una colección de usuario', () => {
    const c = new ColeccionEntity(COLECCION_BASE)
    expect(c.puedeEditar('u-1')).toBe(true)
  })

  it('puedeEditar → false para otro usuario', () => {
    const c = new ColeccionEntity(COLECCION_BASE)
    expect(c.puedeEditar('u-2')).toBe(false)
  })

  it('puedeEditar → false para la editorial sin ser admin', () => {
    const c = new ColeccionEntity(COLECCION_EDITORIAL)
    expect(c.puedeEditar('u-1')).toBe(false)
  })

  it('puedeEditar → true para la editorial si es admin', () => {
    const c = new ColeccionEntity(COLECCION_EDITORIAL)
    expect(c.puedeEditar('admin-1', true)).toBe(true)
  })

  // ── puedeVer ────────────────────────────────────────────────────────────

  it('puedeVer → true para colección pública sin estar autenticado', () => {
    const c = new ColeccionEntity(COLECCION_BASE)
    expect(c.puedeVer()).toBe(true)
  })

  it('puedeVer → true para colección privada del propietario', () => {
    const c = new ColeccionEntity({ ...COLECCION_BASE, esPublica: false })
    expect(c.puedeVer('u-1')).toBe(true)
  })

  it('puedeVer → false para colección privada de otro usuario', () => {
    const c = new ColeccionEntity({ ...COLECCION_BASE, esPublica: false })
    expect(c.puedeVer('u-2')).toBe(false)
  })

  it('puedeVer → true siempre para colección editorial', () => {
    const c = new ColeccionEntity({ ...COLECCION_EDITORIAL, esPublica: false })
    expect(c.puedeVer()).toBe(true)
  })

  // ── actualizarDetalles ──────────────────────────────────────────────────

  it('actualizarDetalles → actualiza el título correctamente', () => {
    const c = new ColeccionEntity(COLECCION_BASE)
    c.actualizarDetalles('u-1', false, { titulo: 'Nuevo Título' })
    expect(c.titulo).toBe('Nuevo Título')
  })

  it('actualizarDetalles → lanza DomainError para usuario sin permisos', () => {
    const c = new ColeccionEntity(COLECCION_BASE)
    expect(() =>
      c.actualizarDetalles('u-2', false, { titulo: 'Hack' })
    ).toThrow(DomainError)
  })

  it('actualizarDetalles → lanza DomainError si el título supera 100 chars', () => {
    const c = new ColeccionEntity(COLECCION_BASE)
    const titulo = 'A'.repeat(101)
    expect(() =>
      c.actualizarDetalles('u-1', false, { titulo })
    ).toThrow(DomainError)
  })

  // ── incrementar / decrementar ────────────────────────────────────────────

  it('incrementarAnimes → aumenta el contador en 1', () => {
    const c = new ColeccionEntity(COLECCION_BASE)
    c.incrementarAnimes()
    expect(c.totalAnimes).toBe(6)
  })

  it('decrementarAnimes → reduce el contador en 1', () => {
    const c = new ColeccionEntity(COLECCION_BASE)
    c.decrementarAnimes()
    expect(c.totalAnimes).toBe(4)
  })

  it('decrementarAnimes → no baja de 0', () => {
    const c = new ColeccionEntity({ ...COLECCION_BASE, totalAnimes: 0 })
    c.decrementarAnimes()
    expect(c.totalAnimes).toBe(0)
  })

  // ── validarLimiteColecciones ─────────────────────────────────────────────

  it('validarLimiteColecciones → no lanza para usuario premium con más de 10', () => {
    expect(() => ColeccionEntity.validarLimiteColecciones(15, true)).not.toThrow()
  })

  it('validarLimiteColecciones → lanza DomainError para usuario free con 10 o más', () => {
    expect(() => ColeccionEntity.validarLimiteColecciones(10, false)).toThrow(DomainError)
  })

  it('validarLimiteColecciones → no lanza para usuario free con menos de 10', () => {
    expect(() => ColeccionEntity.validarLimiteColecciones(9, false)).not.toThrow()
  })
})
