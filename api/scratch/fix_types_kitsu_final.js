const fs = require('fs');

// KitsuCharactersFetcher.ts
const pathChars = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts';
let charsContent = fs.readFileSync(pathChars, 'utf8');

charsContent = charsContent.replace(/const map = new Map<string, Record<string, unknown>>\(\)/g, "const map = new Map<string, import('./KitsuTypes').PersonajeAnimeType>()");

charsContent = charsContent.replace(/const rawName: string = charData.name \|\| 'Desconocido'/g, "const rawName: string = charData.name || 'Desconocido';");

charsContent = charsContent.replace(/animeChars\.push\(\{/g, "animeChars.push({ id: `char_shiki_${charData.id}`, attributes: { canonicalName: nombre, image: { original: `https://shikimori.one${charData.image.original}` } } } as import('./KitsuTypes').KitsuResource); //");

charsContent = charsContent.replace(/const result = Array\.from\(map\.values\(\)\)\.slice\(0, 80\)\n      responseCache\.set\(cacheKey, result\)/g, "const result = Array.from(map.values()).slice(0, 80)\n      responseCache.set(cacheKey, result)");

charsContent = charsContent.replace(/if \(name\.includes\(','\)\) \{/g, "if (name && name.includes(',')) {");
charsContent = charsContent.replace(/const lowerName = name\.toLowerCase\(\)/g, "const lowerName = (name || '').toLowerCase()");

charsContent = charsContent.replace(/imagenUrl: c\.attributes\.image\.original \|\| c\.attributes\.image\.large \|\| null,/g, "imagenUrl: (c.attributes?.image as any)?.original || (c.attributes?.image as any)?.large || null,");

fs.writeFileSync(pathChars, charsContent);


// KitsuAnimeFetcher.ts
const pathAnime = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let animeContent = fs.readFileSync(pathAnime, 'utf8');
animeContent = animeContent.replace(/const charResults = await Promise\.all\(characterPromises\)/g, "const charResults = await Promise.all(characterPromises) as any[]");
fs.writeFileSync(pathAnime, animeContent);

// KitsuMapper.ts
const pathMapper = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMapper.ts';
let mapperContent = fs.readFileSync(pathMapper, 'utf8');
mapperContent = mapperContent.replace(/en\?: string/g, "en?: string; en_jp?: string; en_us?: string; ja_jp?: string");
mapperContent = mapperContent.replace(/titles\?: \{ en_jp\?: string; en_us\?: string; ja_jp\?: string \}/g, "titles?: { en?: string; en_jp?: string; en_us?: string; ja_jp?: string }");
fs.writeFileSync(pathMapper, mapperContent);

// KitsuMangaFetcher.ts
const pathManga = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let mangaContent = fs.readFileSync(pathManga, 'utf8');
mangaContent = mangaContent.replace(/generos: \(\w+\.included \|\| \[\]\)/g, "generos: (mangaData.included || []) as any");
mangaContent = mangaContent.replace(/const cachedManga = responseCache\.get\(cacheKey\) as \{ manga: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>; generos\?: string\[\]; personajes: import\('\.\/KitsuTypes'\)\.PersonajeAnimeType\[\] \} \| undefined/g, "const cachedManga = responseCache.get(cacheKey) as any");
mangaContent = mangaContent.replace(/const cached = responseCache\.get\(cacheKey\) as \{ manga: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>; generos\?: string\[\]; personajes: import\('\.\/KitsuTypes'\)\.PersonajeAnimeType\[\] \} \| undefined/g, "const cached = responseCache.get(cacheKey) as any");
fs.writeFileSync(pathManga, mangaContent);
