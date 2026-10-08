const fs = require('fs');
const file = './api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
const content = fs.readFileSync(file, 'utf8');
const lines = content.split('\n');
const startIndex = lines.findIndex(l => l.includes('async obtenerPopulares('));

const discoverContent = `import { mapKitsuToAnime } from './KitsuMapper'\nimport { responseCache, franquiciaBase } from './KitsuUtils'\nimport { Anime } from '../../../domain/entities/Anime'\nimport { KitsuResource } from '../../../application/types/KitsuTypes'\nimport type { KitsuAnimeFetcher } from './KitsuAnimeFetcher'\n\nconst EXCLUIDOS_POR_GENERO: Record<string, string[]> = {\n  Comedy: ['attack on titan'],\n}\n\nexport class KitsuAnimeDiscoverFetcher {\n  constructor(private fetcher: KitsuAnimeFetcher) {}\n\n` + lines.slice(startIndex, -2).join('\n') + '\n}\n';

const discoverContentReplaced = discoverContent.replace(/this\.fetchKitsuPaginated/g, 'this.fetcher.fetchKitsuPaginated').replace(/this\.obtenerPoolPorGenero/g, 'this.obtenerPoolPorGenero');

fs.writeFileSync('./api/src/infrastructure/external/kitsu/KitsuAnimeDiscoverFetcher.ts', discoverContentReplaced);

lines.splice(startIndex - 1, lines.length - startIndex);
lines.push('}');
fs.writeFileSync(file, lines.join('\n'));
