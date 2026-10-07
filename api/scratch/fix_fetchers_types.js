const fs = require('fs');

// KitsuCharactersFetcher.ts fixes
const pathChars = 'src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts';
let chars = fs.readFileSync(pathChars, 'utf8');

chars = chars.replace(/const res = await fetch\(url, \{ headers: \{ Accept: 'application\/vnd\.api\+json' \} \}\)/g, "const res = await fetch(url, { headers: { Accept: 'application/vnd.api+json' } })");
chars = chars.replace(/const data = \(await res\.json\(\)\) as \{ data: import\('\.\/KitsuTypes'\)\.KitsuResource\[\] \}/g, "const data = (await res.json()) as { data: import('./KitsuTypes').KitsuResource[] }");
chars = chars.replace(/const data = await res\.json\(\)/g, "const data = (await res.json()) as { data: import('./KitsuTypes').KitsuResource[] }");
chars = chars.replace(/const data = await res\.json\(\)/g, "const data = (await res.json()) as { data: import('./KitsuTypes').KitsuResource[] }");

// Replace empty object returns
chars = chars.replace(/return \{\} \| null/g, "return []");
chars = chars.replace(/return null/g, "return []");

// Fix .split() and .toLowerCase() errors by casting to string
chars = chars.replace(/charData\.name\.toLowerCase\(\)/g, "String(charData.name).toLowerCase()");
chars = chars.replace(/charData\.name\.includes\(/g, "String(charData.name).includes(");
chars = chars.replace(/charData\.name\.split\(/g, "String(charData.name).split(");
chars = chars.replace(/c\.attributes\.name\.toLowerCase\(\)/g, "String(c.attributes.name).toLowerCase()");
chars = chars.replace(/c\.attributes\.name\.includes\(/g, "String(c.attributes.name).includes(");
chars = chars.replace(/c\.attributes\.name\.split\(/g, "String(c.attributes.name).split(");

// Fix assignment to `id: {}` -> `id: ''`
chars = chars.replace(/id: \{\},/g, "id: '',");

fs.writeFileSync(pathChars, chars);

// KitsuMangaFetcher.ts fixes
const pathManga = 'src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let manga = fs.readFileSync(pathManga, 'utf8');

manga = manga.replace(/const cached = responseCache\.get\(cacheKey\)\n    if \(cached\)/g, "const cached = responseCache.get(cacheKey) as { anime: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] } | undefined;\n    if (cached)");

manga = manga.replace(/const cachedNow = responseCache\.get\(cacheKey\)\n            if \(cachedNow\)/g, "const cachedNow = responseCache.get(cacheKey) as { anime: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] } | undefined;\n            if (cachedNow)");

manga = manga.replace(/generos: unknown\[\]/g, "generos: string[]");

fs.writeFileSync(pathManga, manga);

// KitsuAnimeFetcher.ts fixes
const pathAnime = 'src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let anime = fs.readFileSync(pathAnime, 'utf8');

anime = anime.replace(/const data = await res\.json\(\)/g, "const data = (await res.json()) as { data: import('./KitsuTypes').KitsuResource[] }");
anime = anime.replace(/return cached as unknown \/\/ will fix manually below/g, "return cached as Partial<import('../../../domain/entities/Anime').Anime>[]");

fs.writeFileSync(pathAnime, anime);
