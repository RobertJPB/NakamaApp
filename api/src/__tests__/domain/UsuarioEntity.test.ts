import { describe, it, expect } from 'vitest'
import { UsuarioEntity } from '../../domain/entities/UsuarioEntity'
import { DomainError } from '../../domain/errors/DomainError'
import { Usuario } from '@nakama/shared'

const mockUsuario = (overrides?: Partial<Usuario>): Usuario => ({
  id: 'user-1',
  email: 'test@example.com',
  username: 'luffy',
  nombreDisplay: 'Monkey D. Luffy',
  perfilPrivado: false,
  resenasPublicas: true,
  listasPublicas: true,
  creadoEn: new Date(),
  actualizadoEn: new Date(),
  role: 'USER',
  esPremium: false,
  ...overrides,
})

describe('UsuarioEntity', () => {
  it('identifica correctamente permisos según rol y suscripción', () => {
    const user = new UsuarioEntity(mockUsuario({ esPremium: false, role: 'USER' }))
    expect(user.puedePersonalizarEstiloNombre()).toBe(false)
    expect(user.esAdmin()).toBe(false)
    expect(user.puedeModerar()).toBe(false)

    const admin = new UsuarioEntity(mockUsuario({ esPremium: true, role: 'ADMIN' }))
    expect(admin.puedePersonalizarEstiloNombre()).toBe(true)
    expect(admin.esAdmin()).toBe(true)
    expect(admin.puedeModerar()).toBe(true)

    const mod = new UsuarioEntity(mockUsuario({ role: 'MOD' }))
    expect(mod.puedeModerar()).toBe(true)
    expect(mod.esAdmin()).toBe(false)
  })

  it('valida formato y longitud de username', () => {
    const user = new UsuarioEntity(mockUsuario())

    expect(() => user.validarUsername('')).toThrow(DomainError)
    expect(() => user.validarUsername('ab')).toThrow('debe tener entre 3 y 30 caracteres')
    expect(() => user.validarUsername('nombre con espacios')).toThrow('solo puede contener')
    expect(() => user.validarUsername('luffy-gear_5')).not.toThrow()
  })

  it('impide personalizar estilo de nombre si el usuario no es premium', () => {
    const user = new UsuarioEntity(mockUsuario({ esPremium: false }))

    expect(() =>
      user.actualizarPerfil({
        nameStyleConfig: { color: '#ff0000', animation: 'glow' },
      })
    ).toThrow('Solo los usuarios de Nakama Plus pueden personalizar')
  })

  it('permite personalizar estilo de nombre si el usuario es premium', () => {
    const user = new UsuarioEntity(mockUsuario({ esPremium: true }))

    user.actualizarPerfil({
      nameStyleConfig: { color: '#ff0000', animation: 'glow' },
      nombreDisplay: 'Luffy Rey Pirata',
    })

    const data = user.toData()
    expect(data.nameStyleConfig?.color).toBe('#ff0000')
    expect(data.nombreDisplay).toBe('Luffy Rey Pirata')
  })

  it('activa y cancela suscripción premium actualizando los invariantes', () => {
    const user = new UsuarioEntity(
      mockUsuario({
        esPremium: false,
        nameStyleConfig: { color: '#gold' },
      })
    )

    const futureDate = new Date(Date.now() + 86400000)
    user.activarPremium(futureDate)
    expect(user.esPremium).toBe(true)
    expect(user.plusExpiresAt).toBe(futureDate)

    user.cancelarPremium()
    expect(user.esPremium).toBe(false)
    expect(user.plusExpiresAt).toBeUndefined()
    expect(user.nameStyleConfig).toBeUndefined()
  })
})
