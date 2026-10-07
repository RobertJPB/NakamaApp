const fs = require('fs');

const pathService = 'src/application/interfaces/IAnimeExternalService.ts';
let contentService = fs.readFileSync(pathService, 'utf8');

// remove AnimeDetalleDTO import
contentService = contentService.replace(/import \{ AnimeDetalleDTO \} from '\.\.\/dto\/anime\/AnimeDetalleDTO'\n/, "");

// put back the types
const returnType = `Promise<{
    anime: Partial<Anime>
    generos?: string[]
    personajes: import('../../infrastructure/external/kitsu/KitsuTypes').PersonajeAnimeType[]
  }>`;

contentService = contentService.replace(/Promise<AnimeDetalleDTO>/g, returnType);
fs.writeFileSync(pathService, contentService);


const pathKitsuService = 'src/infrastructure/external/kitsu/KitsuService.ts';
let contentKitsuService = fs.readFileSync(pathKitsuService, 'utf8');
contentKitsuService = contentKitsuService.replace(/Promise<import\('\.\.\/\.\.\/\.\.\/application\/dto\/anime\/AnimeDetalleDTO'\)\.AnimeDetalleDTO>/g, "Promise<{ anime: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] }>");
fs.writeFileSync(pathKitsuService, contentKitsuService);


const pathAnimeFetcher = 'src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let contentAnimeFetcher = fs.readFileSync(pathAnimeFetcher, 'utf8');
contentAnimeFetcher = contentAnimeFetcher.replace(/Promise<import\('\.\.\/\.\.\/\.\.\/application\/dto\/anime\/AnimeDetalleDTO'\)\.AnimeDetalleDTO>/g, "Promise<{ anime: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] }>");
fs.writeFileSync(pathAnimeFetcher, contentAnimeFetcher);


const pathMangaFetcher = 'src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let contentMangaFetcher = fs.readFileSync(pathMangaFetcher, 'utf8');
contentMangaFetcher = contentMangaFetcher.replace(/Promise<import\('\.\.\/\.\.\/\.\.\/application\/dto\/anime\/AnimeDetalleDTO'\)\.AnimeDetalleDTO>/g, "Promise<{ anime: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] }>");
fs.writeFileSync(pathMangaFetcher, contentMangaFetcher);
