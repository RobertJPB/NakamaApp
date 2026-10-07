import { PartialAnimeAndManga } from './KitsuTypes';
// Wait, I will just write a script to fix KitsuMapper.ts and KitsuAnimeFetcher.ts
const fs = require('fs');

const path1 = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMapper.ts';
let content1 = fs.readFileSync(path1, 'utf8');
content1 = content1.replace(/export function mapKitsuToManga\(kitsuData: KitsuResource\): Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>/g, "export function mapKitsuToManga(kitsuData: KitsuResource): Partial<import('../../../domain/entities/Anime').Anime> & Record<string, unknown>");
fs.writeFileSync(path1, content1);

const path2 = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let content2 = fs.readFileSync(path2, 'utf8');
content2 = content2.replace(/\(manga: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.Anime>\) => \(\{/g, "(manga: Partial<import('../../../domain/entities/Anime').Anime> & Record<string, unknown>) => ({");

// Fix Jikan entry type
content2 = content2.replace(/entry: \{ character: \{ mal_id: number; name\?: string; images\?: \{ jpg\?: \{ image_url: string; webp\?: \{ image_url: string; \}; \}; \}; \} \}/g, "entry: { character?: { mal_id: number; name?: string; images?: { jpg?: { image_url: string }; webp?: { image_url: string } } } }");

// And replace where it accesses webp which doesn't exist under images, it exists under images directly.
// wait, the error said `Property 'webp' does not exist on type '{ jpg?: { image_url: string; } | undefined; }'`
// So images only has `jpg` in the type!
// Let's fix that.
content2 = content2.replace(/images\?: \{ jpg\?: \{ image_url: string; webp\?: \{ image_url: string; \} \| undefined; \} \| undefined; \}/g, "images?: { jpg?: { image_url: string }; webp?: { image_url: string } }");

// Fix KitsuMangaFetcher.ts
const path3 = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let content3 = fs.readFileSync(path3, 'utf8');
content3 = content3.replace(/const res = mapKitsuToManga\(kitsuData\)/g, "const res = mapKitsuToManga(kitsuData) as Partial<import('../../../domain/entities/Anime').Anime> & { sinopsisTraducida?: boolean; capitulos?: number; tomos?: number; estadoPublicacion?: string }");
fs.writeFileSync(path3, content3);
