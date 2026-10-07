const fs = require('fs');

const typesPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuTypes.ts';
let typesContent = fs.readFileSync(typesPath, 'utf8');
if(!typesContent.includes('PersonajeAnimeType')) {
  typesContent += "\nexport type PersonajeAnimeType = { id?: string; externalId?: string; nombre: string; imagenUrl?: string; rol?: string };\n";
  fs.writeFileSync(typesPath, typesContent);
}

const animePath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let animeContent = fs.readFileSync(animePath, 'utf8');
// Fix the map in buscarAvanzado
animeContent = animeContent.replace(/\.map\(\(manga: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>\) => \(\{/g, ".map((manga: Partial<import('../../../domain/entities/Anime').Anime> & Record<string, unknown>) => ({");
fs.writeFileSync(animePath, animeContent);

const mangaPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let mangaContent = fs.readFileSync(mangaPath, 'utf8');

// Fix the return types and data casting
mangaContent = mangaContent.replace(/import\('\.\/KitsuAnimeFetcher'\)\.PersonajeAnimeType/g, "import('./KitsuTypes').PersonajeAnimeType");

mangaContent = mangaContent.replace(/const data = \(await res\.json\(\)\) as \{ data: import\('\.\/KitsuTypes'\)\.KitsuResource, included\?: import\('\.\/KitsuTypes'\)\.KitsuResource\[\] \}/g, "const data = (await res.json()) as { data: import('./KitsuTypes').KitsuResource[], meta?: { count?: number }, included?: import('./KitsuTypes').KitsuResource[] }");
// Restore the single resource one for `obtenerDetalleManga` manually
mangaContent = mangaContent.replace(/const data = \(await res\.json\(\)\) as \{ data: import\('\.\/KitsuTypes'\)\.KitsuResource\[\], meta\?: \{ count\?: number \}, included\?: import\('\.\/KitsuTypes'\)\.KitsuResource\[\] \}\n      const manga = mapKitsuToManga\(data\.data\)/g, "const data = (await res.json()) as { data: import('./KitsuTypes').KitsuResource, included?: import('./KitsuTypes').KitsuResource[] }\n      const manga = mapKitsuToManga(data.data)");

fs.writeFileSync(mangaPath, mangaContent);
