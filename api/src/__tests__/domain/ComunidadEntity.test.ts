import { describe, it, expect } from 'vitest'
import { ComunidadEntity } from '../../domain/entities/ComunidadEntity'
import { DomainError } from '../../domain/errors/DomainError'
import { Comunidad } from '@nakama/shared'

const mockComunidad = (overrides?: Partial<Comunidad>): Comunidad => ({
  id: 'com-1',
  nombre: 'Mugiwara Fans',
  descripcion: 'Comunidad dedicada a One Piece',
  tipo: 'anime',
  esOficial: false,
  esPrivada: false,
  totalMiembros: 10,
  creadoPor: 'user-luffy',
  creadoEn: new Date(),
  ...overrides,
})

describe('ComunidadEntity', () => {
  it('determina si un usuario es el creador y si puede salir de la comunidad', () => {
    const com = new ComunidadEntity(mockComunidad())

    expect(com.esCreador('user-luffy')).toBe(true)
    expect(com.puedeSalir('user-luffy')).toBe(false) // Creador no puede salir

    expect(com.esCreador('user-zoro')).toBe(false)
    expect(com.puedeSalir('user-zoro')).toBe(true) // Miembro normal sí puede salir
  })

  it('determina si requiere aprobación según si es privada o si viene con invitación', () => {
    const publica = new ComunidadEntity(mockComunidad({ esPrivada: false }))
    expect(publica.requiereSolicitudAprobacion(false)).toBe(false)
    expect(publica.requiereSolicitudAprobacion(true)).toBe(false)

    const privada = new ComunidadEntity(mockComunidad({ esPrivada: true }))
    expect(privada.requiereSolicitudAprobacion(false)).toBe(true)
    expect(privada.requiereSolicitudAprobacion(true)).toBe(false)
  })

  it('valida el nombre e impide nombres vacíos o demasiado largos', () => {
    const com = new ComunidadEntity(mockComunidad())

    expect(() => com.validarNombre('')).toThrow(DomainError)
    expect(() => com.validarNombre('ab')).toThrow('debe tener entre 3 y 80 caracteres')
    expect(() => com.validarNombre('a'.repeat(85))).toThrow('debe tener entre 3 y 80 caracteres')
    expect(() => com.validarNombre('Comunidad Válida')).not.toThrow()
  })

  it('actualiza detalles validando invariantes', () => {
    const com = new ComunidadEntity(mockComunidad())

    com.actualizarDetalles({
      nombre: 'Nuevo Nombre',
      descripcion: 'Nueva descripción',
      esPrivada: true,
    })

    const data = com.toData()
    expect(data.nombre).toBe('Nuevo Nombre')
    expect(data.descripcion).toBe('Nueva descripción')
    expect(data.esPrivada).toBe(true)
  })

  it('incrementa y decrementa contador de miembros sin caer por debajo de 0', () => {
    const com = new ComunidadEntity(mockComunidad({ totalMiembros: 1 }))

    com.incrementarMiembros()
    expect(com.totalMiembros).toBe(2)

    com.decrementarMiembros()
    com.decrementarMiembros()
    expect(com.totalMiembros).toBe(0)

    com.decrementarMiembros()
    expect(com.totalMiembros).toBe(0)
  })
})
