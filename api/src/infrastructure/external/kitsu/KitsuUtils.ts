import { crearCacheConRespaldoRedis } from '../../services/RedisCache'
import { logger } from '../../../config/logger'
import { jikanBreaker, myMemoryBreaker } from '../../resilience/CircuitBreaker'

export const KITSU_URL = 'https://kitsu.io/api/edge'
const MAL_CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 horas
const malScoreCache = crearCacheConRespaldoRedis<string, { score: number }>(1000, MAL_CACHE_TTL_MS)

// Cache general para respuestas de API (búsquedas y populares)
const RESPONSE_CACHE_TTL = 60 * 60 * 1000 // 1 hora
export const responseCache = crearCacheConRespaldoRedis<string, unknown>(500, RESPONSE_CACHE_TTL)

export async function getMalScoreForKitsuId(kitsuId: string): Promise<number | null> {
  // Check cache first
  const cached = await malScoreCache.get(kitsuId)
  if (cached !== undefined) {
    return cached.score
  }

  try {
    // Obtener el MAL ID desde el mapping de Kitsu
    const mappingRes = await fetch(
      `${KITSU_URL}/mappings?filter[externalSite]=myanimelist/anime&filter[item_id]=${kitsuId}&filter[item_type]=Anime`,
      { headers: { Accept: 'application/vnd.api+json' } }
    )
    if (!mappingRes.ok) return null
    const mappingData = (await mappingRes.json()) as {
      data?: Array<{ attributes?: { externalId?: string } }>
    }
    const malId = mappingData.data?.[0]?.attributes?.externalId
    if (!malId) return null

    // Consultar Jikan (API pública de MAL) para obtener la nota mediante circuit breaker
    const rounded = await jikanBreaker.execute(async () => {
      const jikanRes = await fetch(`https://api.jikan.moe/v4/anime/${malId}`)
      if (!jikanRes.ok) return null
      const jikanData = (await jikanRes.json()) as { data?: { score?: number } }
      const score = jikanData.data?.score
      if (!score) return null
      return parseFloat(score.toFixed(2))
    })

    if (rounded !== null) {
      malScoreCache.set(kitsuId, { score: rounded })
    }
    return rounded
  } catch {
    // Si falla, simplemente no actualizamos la nota
    return null
  }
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

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t`,
      {
        method: 'POST',
        headers,
        body: 'q=' + encodeURIComponent(text),
      }
    )

    if (res.ok) {
      const data = (await res.json()) as Array<Array<[string, ...unknown[]]>>
      const raw: string = data[0].map((item: [string, ...unknown[]]) => item[0]).join('')
      const clean = raw
        .replace(/\r\n/g, '\n')
        .replace(/([^\n])\n([^\n])/g, '$1 $2')
        .trim()
      if (validar(clean)) return clean
    }
  } catch (err) {
    logger.error({ err }, 'Translation error (POST gtx):')
  }

  // Fallback a clients5 (solo GET soportado usualmente)
  try {
    const res = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=es&q=${encodeURIComponent(text.substring(0, 1500))}`,
      { headers: { 'User-Agent': headers['User-Agent'] } }
    )
    if (res.ok) {
      const data = (await res.json()) as Array<Array<string>>
      const clean = data[0][0]
        .replace(/\r\n/g, '\n')
        .replace(/([^\n])\n([^\n])/g, '$1 $2')
        .trim()
      if (validar(clean)) return clean
    }
  } catch (err) {
    logger.error({ err }, 'Translation error (clients5):')
  }

  // Fallback a MyMemory con chunking para evitar QUERY LENGTH LIMIT EXCEEDED.
  // Fallback a MyMemory con chunking y circuit breaker
  try {
    const clean = await myMemoryBreaker.execute(async () => {
      const chunks = text.match(/[\s\S]{1,450}(?:\s|$)/g) || [text]
      let translated = ''
      for (const chunk of chunks) {
        const res = await fetch(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|es&de=support@nakama.com`
        )
        if (!res.ok) throw new Error(`MyMemory error: status ${res.status}`)
        const data = (await res.json()) as { responseData?: { translatedText?: string } }
        const t = data.responseData?.translatedText
        if (!validar(t)) throw new Error('Respuesta inválida de MyMemory')
        translated += t + ' '
      }

      if (translated.trim().length > 0) {
        const result = translated
          .replace(/\r\n/g, '\n')
          .replace(/([^\n])\n([^\n])/g, '$1 $2')
          .trim()
        if (validar(result)) return result
      }
      return null
    })
    if (clean) return clean
  } catch (err) {
    logger.error({ err }, 'Translation error (MyMemory):')
  }

  // Fallback 4: LibreTranslate (instancias públicas gratuitas)
  const libreInstances = [
    'https://libretranslate.de',
    'https://translate.terraprint.co',
    'https://lt.vern.cc',
  ]
  for (const instance of libreInstances) {
    try {
      const textTruncated = text.substring(0, 3000)
      const res = await fetch(`${instance}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: textTruncated, source: 'en', target: 'es', format: 'text' }),
        signal: AbortSignal.timeout(5000),
      })
      if (res.ok) {
        const data = (await res.json()) as { translatedText?: string }
        const translated = data.translatedText
        if (validar(translated)) {
          logger.info(`[translateText] Success via LibreTranslate: ${instance}`)
          return translated
            .replace(/\r\n/g, '\n')
            .replace(/([^\n])\n([^\n])/g, '$1 $2')
            .trim()
        }
      }
    } catch {
      // next instance
    }
  }

  logger.error('[translateText] All translation providers failed.')
  return null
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
