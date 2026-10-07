const fs = require('fs');

const pathChars = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts';
let charsContent = fs.readFileSync(pathChars, 'utf8');

charsContent = charsContent.replace(/animeChars\.push\(\{ id: `char_shiki_\$\{charData\.id\}`[^]*?\}\)/g, "animeChars.push({ id: `char_shiki_${charData.id}`, attributes: { canonicalName: nombre, image: { original: charData.image && charData.image.original ? `https://shikimori.one${charData.image.original}` : undefined } } } as import('./KitsuTypes').KitsuResource)");
fs.writeFileSync(pathChars, charsContent);

const pathAnime = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let animeContent = fs.readFileSync(pathAnime, 'utf8');
animeContent = animeContent.replace(/as any/g, "as unknown"); // change any to unknown
fs.writeFileSync(pathAnime, animeContent);

const pathManga = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuMangaFetcher.ts';
let mangaContent = fs.readFileSync(pathManga, 'utf8');
mangaContent = mangaContent.replace(/as any/g, "as unknown"); // change any to unknown
fs.writeFileSync(pathManga, mangaContent);
