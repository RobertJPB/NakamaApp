const cp = require('child_process');
const fs = require('fs');
const oldSrc = cp.execSync('git show 41ec11f~1:api/src/infrastructure/external/kitsu/KitsuService.ts', {encoding: 'utf8'});

const malMatch = oldSrc.match(/(async function getMalScoreForKitsuId[\s\S]+?)(\nasync function |\nexport |\nconst )/);
const malCode = malMatch[1];

const transMatch = oldSrc.match(/(async function translateText[\s\S]+?)(\nasync function |\nexport |\nconst )/);
const transCode = transMatch[1];

const utilsCode = `import { crearCacheConRespaldoRedis } from '../../services/RedisCache'

export const KITSU_URL = 'https://kitsu.io/api/edge'
const MAL_CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 horas
const malScoreCache = crearCacheConRespaldoRedis<string, { score: number }>(1000, MAL_CACHE_TTL_MS)

// Cache general para respuestas de API (búsquedas y populares)
const RESPONSE_CACHE_TTL = 60 * 60 * 1000 // 1 hora
export const responseCache = crearCacheConRespaldoRedis<string, any>(500, RESPONSE_CACHE_TTL)

export ${malCode}

export ${transCode}

export function franquiciaBase(titulo: string): string {
  return (titulo || '')
    .toLowerCase()
    .replace(/\\s*\\([^)]*\\)\\s*/g, ' ')
    .replace(/\\s*[:\\-]\\s.*$/, '') // corta en ":" o " - " ("Attack on Titan: Chronicle" -> "attack on titan")
    .replace(/-/g, ' ') // unifica "One-Punch Man" -> "one punch man"
    .replace(/\\b(1st|2nd|3rd|4th|[0-9]+(?:st|nd|rd|th))\\s+(season|series|cour|part)\\b/g, ' ')
    .replace(/\\b(second|third|fourth|fifth)\\s+season\\b/g, ' ')
    .replace(/\\bseason\\s+[0-9]+\\b/g, ' ')
    .replace(/\\bpart\\s+[0-9]+\\b/g, ' ')
    .replace(/\\bchapter\\s+[0-9]+\\s*$/g, '')
    .replace(/\\s+[0-9]+\\s*$/g, '')
    .replace(/\\s*√\\w+\\s*$/g, '')
    .replace(/\\s*:\\s*re(\\s*[0-9]+)?\\s*$/g, '')
    .replace(/\\s+(ii|iii|iv|v|vi|vii|viii)\\s*$/g, '')
    .replace(/\\s+(specials|ova|movie|film|recap)\\s*$/g, '')
    .replace(/\\s+/g, ' ')
    .trim()
}
`;

fs.writeFileSync('api/src/infrastructure/external/kitsu/KitsuUtils.ts', utilsCode);
console.log('Fixed KitsuUtils.ts');
