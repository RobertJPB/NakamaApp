import { describe, it, expect } from 'vitest'
import { Url } from '../Url'
import { ContenidoTexto, ContenidoResena, ContenidoPublicacion, Bio } from '../ContenidoTexto'
import { DomainError } from '../../errors/DomainError'

describe('Url', () => {
  it('acepta una URL válida con https', () => {
    const u = new Url('https://cdn.nakama.app/image.jpg')
    expect(u.value).toBe('https://cdn.nakama.app/image.jpg')
  })

  it('acepta http://localhost en desarrollo', () => {
    const u = new Url('http://localhost:3000/api')
    expect(u.value).toBe('http://localhost:3000/api')
  })

  it('lanza DomainError para URL con string vacío', () => {
    expect(() => new Url('')).toThrow(DomainError)
  })

  it('lanza DomainError para URL malformada', () => {
    expect(() => new Url('no-es-una-url')).toThrow(DomainError)
  })

  it('lanza DomainError para http externo (no localhost)', () => {
    expect(() => new Url('http://api.externa.com/imagen.jpg')).toThrow(DomainError)
  })

  it('lanza DomainError para protocolo peligroso javascript:', () => {
    // El parser de URL lanzará un error antes incluso de llegar a la validación de protocolo
    expect(() => new Url('javascript:alert(1)')).toThrow(DomainError)
  })

  it('lanza DomainError para data: URI', () => {
    expect(() => new Url('data:text/html,<h1>hack</h1>')).toThrow(DomainError)
  })

  it('equals → true para la misma URL', () => {
    const a = new Url('https://cdn.nakama.app/img.jpg')
    const b = new Url('https://cdn.nakama.app/img.jpg')
    expect(a.equals(b)).toBe(true)
  })

  it('equals → false para URLs distintas', () => {
    const a = new Url('https://cdn.nakama.app/a.jpg')
    const b = new Url('https://cdn.nakama.app/b.jpg')
    expect(a.equals(b)).toBe(false)
  })
})

describe('ContenidoTexto', () => {
  it('acepta texto dentro del rango', () => {
    const c = new ContenidoTexto('Hola mundo', { minLength: 5, maxLength: 50 })
    expect(c.value).toBe('Hola mundo')
  })

  it('hace trim del texto', () => {
    const c = new ContenidoTexto('  texto  ', { maxLength: 100 })
    expect(c.value).toBe('texto')
  })

  it('lanza DomainError si está vacío (sin permitirVacio)', () => {
    expect(() => new ContenidoTexto('   ')).toThrow(DomainError)
  })

  it('no lanza si está vacío y permitirVacio=true', () => {
    expect(() => new ContenidoTexto('', { permitirVacio: true })).not.toThrow()
  })

  it('lanza DomainError si supera maxLength', () => {
    const texto = 'A'.repeat(101)
    expect(() => new ContenidoTexto(texto, { maxLength: 100 })).toThrow(DomainError)
  })
})

describe('ContenidoResena factory', () => {
  it('acepta contenido válido para reseña', () => {
    const texto = 'A'.repeat(20)
    expect(() => ContenidoResena(texto)).not.toThrow()
  })

  it('lanza si el contenido de reseña es muy corto (< 10 chars)', () => {
    expect(() => ContenidoResena('Corto')).toThrow(DomainError)
  })

  it('lanza si el contenido supera 5000 chars', () => {
    expect(() => ContenidoResena('A'.repeat(5001))).toThrow(DomainError)
  })
})

describe('Bio factory', () => {
  it('acepta bio vacía', () => {
    expect(() => Bio('')).not.toThrow()
  })

  it('lanza si bio supera 300 chars', () => {
    expect(() => Bio('A'.repeat(301))).toThrow(DomainError)
  })
})

describe('ContenidoPublicacion factory', () => {
  it('acepta publicación corta', () => {
    expect(() => ContenidoPublicacion('¡Hola!')).not.toThrow()
  })

  it('lanza si supera 2000 chars', () => {
    expect(() => ContenidoPublicacion('A'.repeat(2001))).toThrow(DomainError)
  })
})
