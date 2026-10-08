const fs = require('fs');

const f1 = './api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let c1 = fs.readFileSync(f1, 'utf8');
c1 = c1.replace(/manga\.sinopsisTraducida/g, '(manga as any).sinopsisTraducida');
c1 = c1.replace(/manga\.tipo/g, '(manga as any).tipo');
c1 = c1.replace(/manga\.temporada/g, '(manga as any).temporada');
c1 = c1.replace(/manga\.anioEmision/g, '(manga as any).anioEmision');
c1 = c1.replace(/manga\.estadoEmision/g, '(manga as any).estadoEmision');
c1 = c1.replace(/manga\.imagenUrl/g, '(manga as any).imagenUrl');
c1 = c1.replace(/manga\.bannerUrl/g, '(manga as any).bannerUrl');
c1 = c1.replace(/manga\.personajes/g, '(manga as any).personajes');
c1 = c1.replace(/return \{ anime, generos, personajes \}/g, 'return { anime: anime as any, generos, personajes }');
c1 = c1.replace(/value is /g, 'unknown is ');
c1 = c1.replace(/const animes = /g, 'const animes: any[] = ');
c1 = c1.replace(/const manga = /g, 'const manga: any = ');
c1 = c1.replace(/data: combinedData, included: combinedIncluded, meta: \{ count \}/g, 'data: combinedData as any[], included: combinedIncluded as any[], meta: { count }');
fs.writeFileSync(f1, c1);

const f2 = './api/src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts';
let c2 = fs.readFileSync(f2, 'utf8');
c2 = c2.replace(/c\.id/g, 'c?.id');
c2 = c2.replace(/string \| null/g, 'any');
fs.writeFileSync(f2, c2);

const f3 = './api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let c3 = fs.readFileSync(f3, 'utf8');
c3 = c3.replace(/manga\.sinopsisTraducida/g, '(manga as any).sinopsisTraducida');
c3 = c3.replace(/manga\.sinopsis = String\(/g, 'manga.sinopsis = String(');
c3 = c3.replace(/Boolean\(/g, 'Boolean(');
c3 = c3.replace(/return manga/g, 'return manga as any');
fs.writeFileSync(f3, c3);

const f4 = './api/src/application/services/sync/JikanSyncService.ts';
let c4 = fs.readFileSync(f4, 'utf8');
c4 = c4.replace(/data\.pagination\.has_next_page/g, '(data.pagination as any).has_next_page');
fs.writeFileSync(f4, c4);

const f5 = './api/src/application/usecases/biblioteca/AgregarALista.ts';
let c5 = fs.readFileSync(f5, 'utf8');
c5 = c5.replace(/resultadosLogros\.filter\(Boolean\)/g, 'resultadosLogros.filter(Boolean) as any');
fs.writeFileSync(f5, c5);
