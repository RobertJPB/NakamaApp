// Shikimori, MAL y Kitsu devuelven una imagen de relleno ("404 not found", interrogante…)
// cuando un personaje no tiene foto. Esos personajes no se envían al cliente.
const PATRONES_RELLENO = [/\/missing_[a-z]+\.(jpe?g|png)/i, /\/missing\.(jpe?g|png|gif)/i, /questionmark/i]

export function esImagenDeRelleno(url?: string | null): boolean {
  return !!url && PATRONES_RELLENO.some((p) => p.test(url))
}

export function sinImagenesDeRelleno<T extends { imagenUrl?: string | null }>(personajes: T[] | undefined): T[] {
  return (personajes ?? []).filter((p) => !esImagenDeRelleno(p.imagenUrl))
}
