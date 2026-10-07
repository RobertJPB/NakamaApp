const fs = require('fs');
const path = require('path');

// Fix KitsuCharactersFetcher.ts
const charsFile = 'src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts';
let chars = fs.readFileSync(charsFile, 'utf8');

chars = chars.replace(/async buscarPersonajes\(busqueda: string\): Promise<import\('\.\/KitsuTypes'\)\.PersonajeAnimeType\[\]> \{/g, "async buscarPersonajes(busqueda: string): Promise<import('./KitsuTypes').PersonajeAnimeType[]> {");

// `Type '{} | null' is not assignable to type 'PersonajeAnimeType[]'`
chars = chars.replace(/return \{\} \| null;/g, "return [];");
chars = chars.replace(/return null;/g, "return [];");

// Fix KitsuMangaFetcher.ts
const mangaFile = 'src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let manga = fs.readFileSync(mangaFile, 'utf8');

manga = manga.replace(/manga: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime> & Record<string, unknown>/g, "anime: Partial<import('../../../domain/entities/Anime').Anime>");

fs.writeFileSync(charsFile, chars);
fs.writeFileSync(mangaFile, manga);
