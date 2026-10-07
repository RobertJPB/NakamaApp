const fs = require('fs');

const pathAnime = 'src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let contentAnime = fs.readFileSync(pathAnime, 'utf8');

contentAnime = contentAnime.replace(/async obtenerDetalle\(externalId: string\): Promise<\{\n    anime: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>\n    generos\?: string\[\]\n    personajes: import\('\.\/KitsuTypes'\)\.PersonajeAnimeType\[\]\n  \}>/g, "async obtenerDetalle(externalId: string): Promise<import('../../../application/dto/anime/AnimeDetalleDTO').AnimeDetalleDTO>");

contentAnime = contentAnime.replace(/async obtenerDetalle\(externalId: string\): Promise<\{ anime: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>; generos\?: string\[\]; personajes: import\('\.\/KitsuTypes'\)\.PersonajeAnimeType\[\] \}>/g, "async obtenerDetalle(externalId: string): Promise<import('../../../application/dto/anime/AnimeDetalleDTO').AnimeDetalleDTO>");

fs.writeFileSync(pathAnime, contentAnime);


const pathManga = 'src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let contentManga = fs.readFileSync(pathManga, 'utf8');

contentManga = contentManga.replace(/async obtenerDetalleManga\(externalId: string\): Promise<\{\n    manga: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>\n    generos\?: string\[\]\n    personajes: import\('\.\/KitsuTypes'\)\.PersonajeAnimeType\[\]\n  \}>/g, "async obtenerDetalleManga(externalId: string): Promise<import('../../../application/dto/anime/AnimeDetalleDTO').AnimeDetalleDTO>");

contentManga = contentManga.replace(/async obtenerDetalleManga\(externalId: string\): Promise<\{ manga: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>; generos\?: string\[\]; personajes: import\('\.\/KitsuTypes'\)\.PersonajeAnimeType\[\] \}>/g, "async obtenerDetalleManga(externalId: string): Promise<import('../../../application/dto/anime/AnimeDetalleDTO').AnimeDetalleDTO>");

// Wait, the interface expects manga to be named anime, wait IAnimeExternalService expects AnimeDetalleDTO which has `anime: Partial<Anime>`.
// So KitsuMangaFetcher must return `{ anime: mangaMapper(data), generos, personajes }` and not `{ manga: mangaMapper(data), generos, personajes }`
contentManga = contentManga.replace(/return \{\n      manga: animeMap,\n      generos,\n      personajes,\n    \}/g, "return { anime: animeMap, generos, personajes }");

fs.writeFileSync(pathManga, contentManga);
