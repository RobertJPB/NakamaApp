import { describe, it, expect } from 'vitest'
import { UsuarioLogros } from '../UsuarioLogros'

describe('UsuarioLogros', () => {
  it('debe retornar true si no tiene el logro y puede desbloquearlo', () => {
    const logros = new UsuarioLogros('user-1', [])
    expect(logros.puedeDesbloquear({ id: 'logro-1', nombre: 'Primero', condicion: 'test' })).toBe(true)
  })

  it('debe retornar false si ya tiene el logro', () => {
    const logros = new UsuarioLogros('user-1', [
      { id: '1', logroId: 'logro-1', usuarioId: 'user-1', desbloqueadoEn: new Date() }
    ])
    expect(logros.puedeDesbloquear({ id: 'logro-1', nombre: 'Primero', condicion: 'test' })).toBe(false)
  })
})
