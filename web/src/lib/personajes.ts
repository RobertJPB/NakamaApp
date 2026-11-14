// Shikimori, MAL y Kitsu devuelven una imagen de relleno ("404 not found", interrogante…)
// cuando un personaje no tiene foto: esos personajes no se muestran.
const PATRONES_SIN_IMAGEN = [/\/missing_[a-z]+\.(jpe?g|png)/i, /\/missing\.(jpe?g|png|gif)/i, /questionmark/i]

export function tieneImagenReal(url?: string | null): boolean {
  if (!url || !url.trim()) return false
  return !PATRONES_SIN_IMAGEN.some(p => p.test(url))
}

export function conImagenReal<T extends { imagenUrl?: string | null }>(personajes: T[] | null | undefined): T[] {
  return (personajes ?? []).filter(p => tieneImagenReal(p.imagenUrl))
}
