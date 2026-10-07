const fs=require('fs');
let content=fs.readFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', 'utf8');

const kitsuTypes = `
export interface KitsuResource {
  id: string
  type: string
  attributes?: {
    title?: string
    canonicalTitle?: string
    names?: Record<string, string>
    canonicalName?: string
    name?: string
    image?: { original?: string }
    posterImage?: { original?: string }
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

// Insert interfaces at the top after imports
content = content.replace(/import \{ KitsuUtils \} from '\.\/KitsuUtils'/, `import { KitsuUtils } from './KitsuUtils'\n${kitsuTypes}`);

content = content.replace(/\(manga: Record<string, any>\)/g, '(manga: KitsuResource)');
content = content.replace(/\(inc: Record<string, any>\)/g, '(inc: KitsuResource)');
content = content.replace(/\(cat: Record<string, any>\)/g, '(cat: KitsuResource)');
content = content.replace(/\(char: Record<string, any>\)/g, '(char: KitsuResource)');
content = content.replace(/\(p: Record<string, any>\)/g, '(p: PersonajeAnime)');
content = content.replace(/\(m: Record<string, any>\)/g, '(m: KitsuResource)');
content = content.replace(/\(rel: Record<string, any>\)/g, '(rel: KitsuResource)');

content = content.replace(/\(entry: Record<string, any>\) =>\s+entry\.character\?.mal_id/g, "(entry: NonNullable<NonNullable<JikanCharacterResponse['data']>[0]>) => entry.character?.mal_id");
content = content.replace(/jikanChars\.forEach\(\(entry: Record<string, any>\)/g, "jikanChars.forEach((entry: NonNullable<NonNullable<JikanCharacterResponse['data']>[0]>)");
content = content.replace(/shikiChars\.forEach\(\(entry: Record<string, any>\)/g, "shikiChars.forEach((entry: ShikiCharacter)");

content = content.replace(/\(await mappingRes\.json\(\)\) as any/g, "(await mappingRes.json()) as { data?: KitsuResource[] }");
content = content.replace(/\(await jikanRes\.json\(\)\) as any/g, "(await jikanRes.json()) as JikanCharacterResponse");

content = content.replace(/const resultado: any\[\] = \[\]/g, "const resultado: { anime: Partial<Anime>, score: number, rank: number }[] = []");
content = content.replace(/resultado\.map\(\(entry: Record<string, any>\) => entry\.anime\)/g, "resultado.map((entry) => entry.anime)");

content = content.replace(/;\(animeMapping as any\)\.traducido = true/g, "Object.assign(animeMapping, { traducido: true })");
content = content.replace(/;\(animeMapping as any\)\.traducido = false/g, "Object.assign(animeMapping, { traducido: false })");
content = content.replace(/if \(\(animeMapping as any\)\.traducido !== false\)/g, "if ((animeMapping as Partial<Anime> & { traducido?: boolean }).traducido !== false)");

fs.writeFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', content);
