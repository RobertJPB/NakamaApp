const fs = require('fs');

const path = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/const cached = responseCache\.get\(cacheKey\)\n    if \(cached\) return cached as any \/\/ temp/g, "const cached = responseCache.get(cacheKey) as { pageInfo?: { total: number; currentPage: number; lastPage: number }; mangas: Partial<import('../../../domain/entities/Anime').Anime>[] } | undefined\n    if (cached) return cached");

content = content.replace(/const cachedManga = responseCache\.get\(cacheKey\) as any\n    if \(cachedManga\) return cachedManga/g, "const cachedManga = responseCache.get(cacheKey) as { manga: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] } | undefined\n    if (cachedManga) return cachedManga");

content = content.replace(/const cached = responseCache\.get\(cacheKey\) as any\n    if \(cached\) return cached/g, "const cached = responseCache.get(cacheKey) as { manga: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] } | undefined\n    if (cached) return cached");

fs.writeFileSync(path, content);
