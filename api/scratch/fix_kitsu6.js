const fs = require('fs');
const path1 = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMapper.ts';
let content1 = fs.readFileSync(path1, 'utf8');

content1 = content1.replace(/export function mapKitsuToManga\(kitsuData: KitsuResource\): Record<string, unknown>/g, "export function mapKitsuToManga(kitsuData: KitsuResource): Partial<import('../../../domain/entities/Anime').Anime>");

fs.writeFileSync(path1, content1);

const path2 = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let content2 = fs.readFileSync(path2, 'utf8');

// Fix manga map typing to accept Partial<Anime> instead of Record<string, unknown>
content2 = content2.replace(/\(manga: import\('\.\/KitsuTypes'\)\.KitsuResource & \{ externalId\?: string; estadoPublicacion\?: string; capitulos\?: number; tipo\?: string; \}\)/g, "(manga: Partial<import('../../../domain/entities/Anime').Anime>)");

// Fix character types to not have optional character object
content2 = content2.replace(/entry: \{ character\?: \{/g, "entry: { character: {");

fs.writeFileSync(path2, content2);
