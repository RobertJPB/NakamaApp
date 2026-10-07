const fs = require('fs');
let content = fs.readFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts', 'utf8');

content = content.replace(/mangas: any\[\]/g, "mangas: Partial<import('../../../domain/entities/Anime').Anime>[]");
content = content.replace(/manga: any/g, "manga: Partial<import('../../../domain/entities/Anime').Anime>");
content = content.replace(/personajes: any\[\]/g, "personajes: import('./KitsuAnimeFetcher').PersonajeAnimeType[]");

content = content.replace(/const data = \(await res\.json\(\)\) as any/g, "const data = (await res.json()) as { data: import('./KitsuTypes').KitsuResource[], meta?: { count?: number }, included?: import('./KitsuTypes').KitsuResource[] }");
// For the single resource one in obtenerDetalleManga, wait, data could be a single resource!
// Let's replace the second one manually
content = content.replace(/const data = \(await res\.json\(\)\) as \{ data: import\('\.\/KitsuTypes'\)\.KitsuResource\[\], meta\?: \{ count\?: number \}, included\?: import\('\.\/KitsuTypes'\)\.KitsuResource\[\] \}/, "const data = (await res.json()) as { data: import('./KitsuTypes').KitsuResource[], meta?: { count?: number }, included?: import('./KitsuTypes').KitsuResource[] }"); // first one is array
content = content.replace(/const data = \(await res\.json\(\)\) as \{ data: import\('\.\/KitsuTypes'\)\.KitsuResource\[\], meta\?: \{ count\?: number \}, included\?: import\('\.\/KitsuTypes'\)\.KitsuResource\[\] \}/, "const data = (await res.json()) as { data: import('./KitsuTypes').KitsuResource, included?: import('./KitsuTypes').KitsuResource[] }"); // second one is single

content = content.replace(/\(inc: any\)/g, "(inc: import('./KitsuTypes').KitsuResource)");
content = content.replace(/\(c: any\)/g, "(c: import('./KitsuTypes').KitsuResource)");

// In chars map, output is PersonajeAnimeType
content = content.replace(/\.map\(\(c: import\('\.\/KitsuTypes'\)\.KitsuResource\) => \(\{/g, ".map((c: import('./KitsuTypes').KitsuResource): import('./KitsuAnimeFetcher').PersonajeAnimeType => ({");

// In filter after map
content = content.replace(/\.filter\(\(c: import\('\.\/KitsuTypes'\)\.KitsuResource\)/g, ".filter((c: import('./KitsuAnimeFetcher').PersonajeAnimeType)");

fs.writeFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts', content);
