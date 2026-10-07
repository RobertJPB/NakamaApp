const fs = require('fs');

// KitsuAnimeFetcher
const pathAnime = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let animeContent = fs.readFileSync(pathAnime, 'utf8');

// replace "async buscarAnimes(busqueda: string, pagina = 1, perPage = 20) {"
animeContent = animeContent.replace(/async buscarAnimes\(busqueda: string, pagina = 1, perPage = 20\) \{/, "async buscarAnimes(busqueda: string, pagina = 1, perPage = 20): Promise<{ pageInfo?: { total: number; currentPage: number; lastPage: number }; animes: Partial<import('../../../domain/entities/Anime').Anime>[] }> {");

// replace "async obtenerDetalle(externalId: string) {"
animeContent = animeContent.replace(/async obtenerDetalle\(externalId: string\) \{/, "async obtenerDetalle(externalId: string): Promise<{ anime: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] }> {");

// replace "async obtenerPopulares("
animeContent = animeContent.replace(/async obtenerPopulares\(\n    pagina = 1,\n    perPage = 18,\n    genre\?: string,\n    seasonYear\?: number,\n    tipo\?: string,\n    demografia\?: string,\n    temporada\?: string\n  \) \{/, "async obtenerPopulares(\n    pagina = 1,\n    perPage = 18,\n    genre?: string,\n    seasonYear?: number,\n    tipo?: string,\n    demografia?: string,\n    temporada?: string\n  ): Promise<Partial<import('../../../domain/entities/Anime').Anime>[]> {");

// replace "async obtenerEnEmision(pagina = 1, perPage = 20) {"
animeContent = animeContent.replace(/async obtenerEnEmision\(pagina = 1, perPage = 20\) \{/, "async obtenerEnEmision(pagina = 1, perPage = 20): Promise<Partial<import('../../../domain/entities/Anime').Anime>[]> {");

fs.writeFileSync(pathAnime, animeContent);


// KitsuCharactersFetcher
const pathChars = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts';
let charsContent = fs.readFileSync(pathChars, 'utf8');

charsContent = charsContent.replace(/async buscarPersonajes\(busqueda: string\) \{/, "async buscarPersonajes(busqueda: string): Promise<import('./KitsuTypes').PersonajeAnimeType[]> {");

// `animeTitulo` property
charsContent = charsContent.replace(/animeTitulo: null,/g, ""); // remove animeTitulo as it doesn't exist on PersonajeAnimeType
charsContent = charsContent.replace(/const rawName: string = charData\.name \|\| 'Desconocido';/g, "const rawName: string = charData.name || 'Desconocido'");

fs.writeFileSync(pathChars, charsContent);


// KitsuMangaFetcher
const pathManga = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let mangaContent = fs.readFileSync(pathManga, 'utf8');

mangaContent = mangaContent.replace(/async buscarMangas\(busqueda: string, pagina = 1, perPage = 20\) \{/, "async buscarMangas(busqueda: string, pagina = 1, perPage = 20): Promise<{ pageInfo?: { total: number; currentPage: number; lastPage: number }; mangas: Partial<import('../../../domain/entities/Anime').Anime>[] }> {");

mangaContent = mangaContent.replace(/async obtenerDetalleManga\(externalId: string\) \{/, "async obtenerDetalleManga(externalId: string): Promise<{ manga: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] }> {");

// fix generos
mangaContent = mangaContent.replace(/generos: \(mangaData\.included \|\| \[\]\) as unknown,/g, "generos: (mangaData.included || []).map(g => g.attributes?.name).filter(Boolean) as string[],");
mangaContent = mangaContent.replace(/generos: mangaData\.included as unknown,/g, "generos: (mangaData.included || []).map(g => g.attributes?.name).filter(Boolean) as string[],");

fs.writeFileSync(pathManga, mangaContent);
