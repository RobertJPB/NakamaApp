import { crearCacheConRespaldoRedis } from '../../services/RedisCache'

const KITSU_URL = 'https://kitsu.io/api/edge'
const MAL_CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 horas
const malScoreCache = crearCacheConRespaldoRedis<string, { score: number }>(1000, MAL_CACHE_TTL_MS)

// Cache general para respuestas de API (búsquedas y populares)
const RESPONSE_CACHE_TTL = 60 * 60 * 1000 // 1 hora
const responseCache = crearCacheConRespaldoRedis<string, any>(500, RESPONSE_CACHE_TTL)

export async function getMalScoreForKitsuId(kitsuId: string): Promise<number | null> {
  // Check cache first
  const cached = malScoreCache.get(kitsuId)
  if (cached !== undefined) {
    return cached.score
  }
export async function translateText(text: string): Promise<string | null> {
  if (!text) return null

  const esErrorTraduccion = (t: string) => /QUERY LENGTH/i.test(t) || /MAX ALLOWED QUERY/i.test(t)

  // El resultado limpio debe verse como texto, no como mensaje de error de la API de traducción
  const validar = (t: string | undefined): t is string =>
    !!t && !esErrorTraduccion(t) && !t.startsWith('QUERY')

  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
  }
export function franquiciaBase(titulo: string): string {
  return (titulo || '')
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s*[:\-]\s.*$/, '') // corta en ":" o " - " ("Attack on Titan: Chronicle" -> "attack on titan")
    .replace(/-/g, ' ') // unifica "One-Punch Man" -> "one punch man"
    .replace(/\b(1st|2nd|3rd|4th|[0-9]+(?:st|nd|rd|th))\s+(season|series|cour|part)\b/g, ' ')
    .replace(/\b(second|third|fourth|fifth)\s+season\b/g, ' ')
    .replace(/\bseason\s+[0-9]+\b/g, ' ')
    .replace(/\bpart\s+[0-9]+\b/g, ' ')
    .replace(/\bchapter\s+[0-9]+\s*$/g, '')
    .replace(/\s+[0-9]+\s*$/g, '')
    .replace(/\s*√\w+\s*$/g, '')
    .replace(/\s*:\s*re(\s*[0-9]+)?\s*$/g, '')
    .replace(/\s+(ii|iii|iv|v|vi|vii|viii)\s*$/g, '')
    .replace(/\s+(specials|ova|movie|film|recap)\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
