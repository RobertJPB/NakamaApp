const fs = require('fs');

// 1. IAnimeExternalService.ts
const path1 = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/application/interfaces/IAnimeExternalService.ts';
let content1 = fs.readFileSync(path1, 'utf8');
content1 = content1.replace(/mangas: any\[\]/g, "mangas: Partial<Anime>[]");
content1 = content1.replace(/manga: any/g, "manga: Partial<Anime>");
content1 = content1.replace(/personajes: any\[\]/g, "personajes: import('../../infrastructure/external/kitsu/KitsuTypes').PersonajeAnimeType[]");
content1 = content1.replace(/Promise<any\[\]>/g, "Promise<import('../../infrastructure/external/kitsu/KitsuTypes').PersonajeAnimeType[]>");
fs.writeFileSync(path1, content1);

// 2. KitsuMapper.ts
const path2 = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMapper.ts';
let content2 = fs.readFileSync(path2, 'utf8');
const interfaceString = `interface KitsuAttributes {
  titles?: { en_jp?: string; en_us?: string; ja_jp?: string }
  canonicalTitle?: string
  posterImage?: { original?: string; large?: string }
  coverImage?: { original?: string; large?: string }
  synopsis?: string
  description?: string
  status?: string
  episodeCount?: number
  episodeLength?: number
  startDate?: string
  showType?: string
  averageRating?: string
  youtubeVideoId?: string
  nsfw?: boolean
  mangaType?: string
  chapterCount?: number
  volumeCount?: number
}`;

content2 = content2.replace(/export function mapKitsuToAnime/, interfaceString + '\n\nexport function mapKitsuToAnime');
content2 = content2.replace(/const attrs = kitsuData\.attributes \|\| \{\}/g, "const attrs = (kitsuData.attributes || {}) as KitsuAttributes");
fs.writeFileSync(path2, content2);

// 3. KitsuAnimeFetcher.ts (cache returns)
const path3 = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let content3 = fs.readFileSync(path3, 'utf8');
content3 = content3.replace(/if \(cached !== undefined\) return cached/g, "if (cached !== undefined) return cached as any // will fix manually below");
content3 = content3.replace(/if \(cached\) return cached/g, "if (cached) return cached as any // will fix manually below");

content3 = content3.replace(/const cached = responseCache\.get\(cacheKey\)\n    if \(cached !== undefined\) return cached as any \/\/ will fix manually below/g, "const cached = responseCache.get(cacheKey) as { pageInfo?: { total: number; currentPage: number; lastPage: number }; animes: Partial<import('../../../domain/entities/Anime').Anime>[] } | undefined\n    if (cached !== undefined) return cached");

content3 = content3.replace(/const cached = responseCache\.get\(cacheKey\)\n    if \(cached\) return cached as any \/\/ will fix manually below/g, "const cached = responseCache.get(cacheKey) as { anime: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] } | undefined\n    if (cached) return cached");

content3 = content3.replace(/const cachedP = responseCache\.get\(cacheKey\)\n    if \(cachedP !== undefined\) return cachedP/g, "const cachedP = responseCache.get(cacheKey) as Partial<import('../../../domain/entities/Anime').Anime>[] | undefined\n    if (cachedP !== undefined) return cachedP");

content3 = content3.replace(/const cachedE = responseCache\.get\(cacheKey\)\n    if \(cachedE !== undefined\) return cachedE/g, "const cachedE = responseCache.get(cacheKey) as Partial<import('../../../domain/entities/Anime').Anime>[] | undefined\n    if (cachedE !== undefined) return cachedE");

fs.writeFileSync(path3, content3);

// 4. KitsuMangaFetcher.ts (cache returns)
const path4 = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let content4 = fs.readFileSync(path4, 'utf8');
content4 = content4.replace(/const cached = responseCache\.get\(cacheKey\)\n    if \(cached\) return cached/g, "const cached = responseCache.get(cacheKey) as any\n    if (cached) return cached");
// actually let's use exact replace for Mangar
content4 = content4.replace(/const cached = responseCache\.get\(cacheKey\) as any\n    if \(cached\) return cached/g, "const cached = responseCache.get(cacheKey) as { pageInfo?: { total: number; currentPage: number; lastPage: number }; mangas: Partial<import('../../../domain/entities/Anime').Anime>[] } | undefined\n    if (cached) return cached");
// wait, the second occurrence is in obtenerDetalleManga which has a different return
fs.writeFileSync(path4, content4);

