import { describe, it, expect } from 'vitest'
import { mensajeErrorAuth, ErrorAuth, MENSAJE_GENERICO } from '../erroresAuth'

describe('mensajeErrorAuth', () => {
  it('traduce por código de Supabase', () => {
    expect(mensajeErrorAuth({ code: 'invalid_credentials', message: 'Invalid login credentials' }))
      .toBe('El correo o la contraseña no son correctos.')
    expect(mensajeErrorAuth({ code: 'email_not_confirmed' })).toMatch(/confirmado tu correo/)
  })

  it('traduce por texto cuando no hay código', () => {
    expect(mensajeErrorAuth({ message: 'missing email or phone' })).toBe('Escribe tu correo electrónico.')
    expect(mensajeErrorAuth({ message: 'User already registered' })).toMatch(/Ya existe una cuenta/)
    expect(mensajeErrorAuth({ message: 'Password should be at least 6 characters.' })).toMatch(/al menos 6/)
    expect(mensajeErrorAuth(new TypeError('Failed to fetch'))).toMatch(/No hay conexión/)
  })

  it('usa el límite de peticiones por estado 429', () => {
    expect(mensajeErrorAuth({ status: 429, message: 'whatever' })).toMatch(/Demasiados intentos/)
  })

  it('nunca devuelve el texto en inglés: si no lo reconoce, usa el mensaje por defecto', () => {
    expect(mensajeErrorAuth({ message: 'Some unexpected english error' })).toBe(MENSAJE_GENERICO)
    expect(mensajeErrorAuth({ message: 'Unexpected' }, 'No se pudo iniciar sesión.')).toBe('No se pudo iniciar sesión.')
    expect(mensajeErrorAuth(undefined)).toBe(MENSAJE_GENERICO)
  })

  it('ErrorAuth lleva el mensaje ya traducido', () => {
    expect(new ErrorAuth({ code: 'weak_password' }).message).toMatch(/demasiado débil/)
    expect(new ErrorAuth(null, 'Mensaje propio').message).toBe('Mensaje propio')
  })
})
