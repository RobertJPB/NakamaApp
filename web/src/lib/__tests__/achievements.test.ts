import { describe, it, expect } from 'vitest'
import { getPixelSvgForLogro, PIXEL_ICONS } from '../../lib/achievements'

describe('getPixelSvgForLogro', () => {
  it('devuelve PIXEL_ICONS.ESTRELLA para logro nulo/vacío', () => {
    // @ts-expect-error -- test de null
    expect(getPixelSvgForLogro(null)).toBe(PIXEL_ICONS.ESTRELLA)
  })

  it('detecta logros de anime por condicion', () => {
    const svg = getPixelSvgForLogro({ condicion: 'PRIMER_ANIME', nombre: 'Otaku' })
    expect(svg).toBe(PIXEL_ICONS.ANIME)
  })

  it('detecta logros de reseña', () => {
    const svg = getPixelSvgForLogro({ condicion: 'PRIMERA_RESENA' })
    expect(svg).toBe(PIXEL_ICONS.RESENA)
  })

  it('detecta logros de completado', () => {
    const svg = getPixelSvgForLogro({ condicion: 'DIEZ_COMPLETADOS' })
    expect(svg).toBe(PIXEL_ICONS.COMPLETADO)
  })

  it('detecta logros de película', () => {
    const svg = getPixelSvgForLogro({ condicion: 'PRIMERA_PELICULA' })
    expect(svg).toBe(PIXEL_ICONS.PELICULA)
  })

  it('detecta logros de comunidad', () => {
    const svg = getPixelSvgForLogro({ condicion: 'PRIMERA_COMUNIDAD' })
    expect(svg).toBe(PIXEL_ICONS.COMUNIDAD)
  })

  it('detecta logros de seguidores', () => {
    const svg = getPixelSvgForLogro({ condicion: 'PRIMER_SEGUIDOR' })
    expect(svg).toBe(PIXEL_ICONS.SEGUIDOR)
  })

  it('detecta logros de manga', () => {
    const svg = getPixelSvgForLogro({ condicion: 'PRIMER_MANGA' })
    expect(svg).toBe(PIXEL_ICONS.MANGA)
  })

  it('detecta logros de abandono', () => {
    const svg = getPixelSvgForLogro({ condicion: 'PRIMER_DROP' })
    expect(svg).toBe(PIXEL_ICONS.ABANDONADO)
  })

  it('usa nombre si no hay condicion', () => {
    const svg = getPixelSvgForLogro({ nombre: 'Primer Anime' })
    expect(svg).toBe(PIXEL_ICONS.ANIME)
  })

  it('el fallback es determinístico (mismo nombre siempre da mismo icono)', () => {
    const logro = { nombre: 'Logro sin mapeo específico xyzabc' }
    const svg1 = getPixelSvgForLogro(logro)
    const svg2 = getPixelSvgForLogro(logro)
    expect(svg1).toBe(svg2)
  })

  it('el fallback devuelve un SVG válido (contiene <svg)', () => {
    const svg = getPixelSvgForLogro({ nombre: 'Logro rarito xyz123' })
    expect(svg).toContain('<svg')
  })
})
