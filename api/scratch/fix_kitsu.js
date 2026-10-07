const fs=require('fs');
let content=fs.readFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', 'utf8');

// Define KitsuResource if it's not defined
const kitsuTypes = `
export interface KitsuResource {
  id: string
  type: string
  attributes?: {
    title?: string
    names?: Record<string, string>
    canonicalName?: string
    name?: string
    image?: { original?: string }
    externalSite?: string
    [key: string]: unknown
  }
  relationships?: Record<string, unknown>
}

export interface JikanCharacterResponse {
  data?: Array<{
    character?: {
      mal_id: number
      images?: {
        jpg?: { image_url: string }
      }
    }
  }>
}

export interface ShikiCharacter {
  id: number
  name: string
  image?: { original: string }
}
`
content = content.replace(/import \{ KitsuUtils \} from '\.\/KitsuUtils'/, `import { KitsuUtils } from './KitsuUtils'\n${kitsuTypes}`);

// Replace record types
content = content.replace(/Record<string, any>/g, 'KitsuResource');
content = content.replace(/jikanChars\.forEach\(\(entry: KitsuResource\)/g, "jikanChars.forEach((entry: NonNullable<NonNullable<JikanCharacterResponse['data']>[0]['character']>)");
content = content.replace(/shikiChars\.forEach\(\(entry: KitsuResource\)/g, "shikiChars.forEach((entry: ShikiCharacter)");
content = content.replace(/const jikanData = \(await jikanRes\.json\(\)\) as any/g, "const jikanData = (await jikanRes.json()) as JikanCharacterResponse");
content = content.replace(/const mappingData = \(await mappingRes\.json\(\)\) as any/g, "const mappingData = (await mappingRes.json()) as { data?: KitsuResource[] }");
content = content.replace(/const resultado: any\[\] = \[\]/g, "const resultado: { anime: Partial<Anime>, score: number, rank: number }[] = []");
content = content.replace(/resultado\.map\(\(entry: KitsuResource\) => entry\.anime\)/g, "resultado.map((entry) => entry.anime)");

// Remove any from traducido
content = content.replace(/\(animeMapping as any\)\.traducido = true/g, 'Object.assign(animeMapping, { traducido: true })');
content = content.replace(/\(animeMapping as any\)\.traducido = false/g, 'Object.assign(animeMapping, { traducido: false })');
content = content.replace(/if \(\(animeMapping as any\)\.traducido !== false\)/g, 'if ((animeMapping as Partial<Anime> & { traducido?: boolean }).traducido !== false)');

fs.writeFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', content);
