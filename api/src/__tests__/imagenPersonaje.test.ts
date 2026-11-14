import { describe, it, expect } from 'vitest'
import { esImagenDeRelleno, sinImagenesDeRelleno } from '../application/services/imagenPersonaje'

describe('imagenPersonaje', () => {
  it('reconoce las imágenes de relleno de Shikimori, MAL y Kitsu', () => {
    expect(esImagenDeRelleno('https://shikimori.one/assets/globals/missing_original.jpg')).toBe(true)
    expect(esImagenDeRelleno('https://cdn.myanimelist.net/images/questionmark_23.gif')).toBe(true)
    expect(esImagenDeRelleno('https://media.kitsu.app/images/original/missing.png')).toBe(true)
    expect(esImagenDeRelleno('https://shikimori.one/system/characters/original/188176.jpg?1711315849')).toBe(false)
  })

  it('quita de la lista solo los personajes con imagen de relleno', () => {
    const lista = [
      { nombre: 'Fern', imagenUrl: 'https://shikimori.one/system/characters/original/188176.jpg' },
      { nombre: 'Bartender', imagenUrl: 'https://shikimori.one/assets/globals/missing_original.jpg' },
      { nombre: 'Sin URL' },
    ]
    expect(sinImagenesDeRelleno(lista).map((p) => p.nombre)).toEqual(['Fern', 'Sin URL'])
  })
})
