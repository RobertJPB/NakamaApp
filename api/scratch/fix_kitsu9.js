const fs=require('fs');
let content=fs.readFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', 'utf8');

content = content.replace(/jikanChars\.forEach\(\(entry: \{ character: \{ mal_id: number; name\?: string; images\?: \{ jpg\?: \{ image_url: string; webp\?: \{ image_url: string \} \} \} \} \}\) => \{/g, "jikanChars.forEach((entry: NonNullable<NonNullable<typeof jikanData['data']>[0]>) => {\nif(!entry.character) return;");

content = content.replace(/jikanChars\.forEach\(\(entry: \{ character: \{ mal_id: number; name\?: string; images\?: \{ jpg\?: \{ image_url: string; webp\?: \{ image_url: string; \}; \}; \}; \} \}\) => \{/g, "jikanChars.forEach((entry: NonNullable<NonNullable<typeof jikanData['data']>[0]>) => {\nif(!entry.character) return;");

content = content.replace(/entry\.character\.images\?\.webp\?\.image_url/g, "entry.character.images?.webp?.image_url"); // this shouldn't be inside jpg

fs.writeFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', content);
