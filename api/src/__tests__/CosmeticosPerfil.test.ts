import { describe, it, expect } from 'vitest'
import * as shared from '@nakama/shared'
import * as api from '../domain/value-objects/CosmeticosPerfil'

// La API tiene su propia copia del catálogo (no puede importar valores de @nakama/shared
// en producción): si alguien añade un fondo o marco en un lado y no en el otro, falla aquí.
describe('Catálogo de cosméticos del perfil', () => {
  const resumir = (lista: readonly { id: string; nombre: string; premium: boolean }[]) =>
    Object.fromEntries(lista.map((c) => [c.id, { nombre: c.nombre, premium: c.premium }]))

  it('la API y la web tienen los mismos marcos', () => {
    expect(api.MARCOS_PERFIL).toEqual(resumir(shared.MARCOS_PERFIL))
  })

  it('la API y la web tienen los mismos fondos', () => {
    expect(api.FONDOS_PERFIL).toEqual(resumir(shared.FONDOS_PERFIL))
  })

  it('la beta y el prefijo de los fondos coinciden', () => {
    expect(api.COSMETICOS_PLUS_GRATIS_EN_BETA).toBe(shared.COSMETICOS_PLUS_GRATIS_EN_BETA)
    expect(api.PREFIJO_FONDO).toBe(shared.PREFIJO_FONDO)
  })
})
