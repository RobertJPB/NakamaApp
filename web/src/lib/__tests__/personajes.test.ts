import { describe, it, expect } from 'vitest'
import { tieneImagenReal, conImagenReal } from '../personajes'

describe('tieneImagenReal', () => {
  it('descarta las imágenes de relleno de Shikimori, MAL y Kitsu', () => {
    expect(tieneImagenReal('https://shikimori.one/assets/globals/missing_original.jpg')).toBe(false)
    expect(tieneImagenReal('https://cdn.myanimelist.net/images/questionmark_23.gif')).toBe(false)
    expect(tieneImagenReal('https://media.kitsu.app/images/original/missing.png')).toBe(false)
    expect(tieneImagenReal('')).toBe(false)
    expect(tieneImagenReal(undefined)).toBe(false)
  })

  it('acepta fotos reales', () => {
    expect(tieneImagenReal('https://shikimori.one/system/characters/original/188176.jpg?1711315849')).toBe(true)
  })

  it('filtra la lista', () => {
    const lista = [
      { nombre: 'Fern', imagenUrl: 'https://shikimori.one/system/characters/original/188176.jpg' },
      { nombre: 'Bartender', imagenUrl: 'https://shikimori.one/assets/globals/missing_original.jpg' },
    ]
    expect(conImagenReal(lista).map(p => p.nombre)).toEqual(['Fern'])
  })
})
