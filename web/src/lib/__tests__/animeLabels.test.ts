import { describe, it, expect } from 'vitest'
import { tipoAnimeLabel, traducirGenero } from '../../lib/animeLabels'

describe('tipoAnimeLabel', () => {
  it('devuelve "Anime" para tipo TV', () => {
    expect(tipoAnimeLabel('TV')).toBe('Anime')
  })

  it('es case-insensitive', () => {
    expect(tipoAnimeLabel('tv')).toBe('Anime')
    expect(tipoAnimeLabel('movie')).toBe('Película')
  })

  it('devuelve la etiqueta correcta para cada tipo', () => {
    expect(tipoAnimeLabel('TV_SHORT')).toBe('Corto')
    expect(tipoAnimeLabel('MOVIE')).toBe('Película')
    expect(tipoAnimeLabel('SPECIAL')).toBe('Especial')
    expect(tipoAnimeLabel('OVA')).toBe('OVA')
    expect(tipoAnimeLabel('ONA')).toBe('ONA')
    expect(tipoAnimeLabel('MUSIC')).toBe('Música')
  })

  it('devuelve el tipo original si no está en el mapa', () => {
    expect(tipoAnimeLabel('DESCONOCIDO')).toBe('DESCONOCIDO')
  })

  it('devuelve string vacío si tipo es undefined', () => {
    expect(tipoAnimeLabel(undefined)).toBe('')
  })

  it('devuelve string vacío si tipo es null', () => {
    expect(tipoAnimeLabel(null)).toBe('')
  })

  it('devuelve string vacío si tipo es string vacío', () => {
    expect(tipoAnimeLabel('')).toBe('')
  })
})

describe('traducirGenero', () => {
  it('traduce géneros ingleses al español', () => {
    expect(traducirGenero('Action')).toBe('Acción')
    expect(traducirGenero('Comedy')).toBe('Comedia')
    expect(traducirGenero('Romance')).toBe('Romance')
    expect(traducirGenero('Horror')).toBe('Terror')
    expect(traducirGenero('Fantasy')).toBe('Fantasía')
  })

  it('traduce géneros con espacios', () => {
    expect(traducirGenero('Sci-Fi')).toBe('Ciencia Ficción')
    expect(traducirGenero('Slice of Life')).toBe('Recuentos de la vida')
    expect(traducirGenero('Mahou Shoujo')).toBe('Chicas Mágicas')
  })

  it('devuelve el género original si no está en el mapa', () => {
    expect(traducirGenero('Isekai')).toBe('Isekai')
    expect(traducirGenero('Desconocido')).toBe('Desconocido')
  })

  it('es case-sensitive (los géneros originales están en PascalCase)', () => {
    // 'action' (minúsculas) no está en el mapa → devuelve el original
    expect(traducirGenero('action')).toBe('action')
  })
})
