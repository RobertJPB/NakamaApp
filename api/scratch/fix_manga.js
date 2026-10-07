const fs = require('fs');

const path = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let content = fs.readFileSync(path, 'utf8');

// I'll just write it correctly.
content = content.replace(/const cached = responseCache\.get\(cacheKey\) as \{ pageInfo\?: \{ total: number; currentPage: number; lastPage: number \}; mangas: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>\[\] \} \| undefined\n    if \(cached\) return cached/g, "const cached = responseCache.get(cacheKey)\n    if (cached) return cached as any // temp");

fs.writeFileSync(path, content);
