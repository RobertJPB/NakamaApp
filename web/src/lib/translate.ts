/**
 * Traduce texto del inglés al español directamente desde el navegador.
 * Usa Google Translate unofficial API que funciona desde IPs de usuarios (no de servidores).
 */
export async function translateToSpanish(text: string): Promise<string | null> {
  if (!text || text.trim().length === 0) return null

  // Si ya parece español (tiene palabras comunes en español), no traducir
  const spanishIndicators = /\b(la|el|los|las|un|una|que|de|en|con|por|para|del|al|es|son|fue|era|hay|pero|sin|más|también|cuando|donde)\b/gi
  const spanishMatches = text.match(spanishIndicators) || []
  if (spanishMatches.length > 5) return text // ya está en español

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t&q=${encodeURIComponent(text.substring(0, 4000))}`
    )
    if (!res.ok) throw new Error('gtx failed')
    const data = await res.json()
    const translated: string = data[0].map((item: [string]) => item[0]).join('')
    if (translated && translated.length > 0) {
      return translated.replace(/\r\n/g, '\n').replace(/([^\n])\n([^\n])/g, '$1 $2').trim()
    }
  } catch {
    // silently fail
  }

  return null
}
