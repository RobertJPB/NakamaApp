const fs = require('fs');

const path = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts';
let content = fs.readFileSync(path, 'utf8');

// fix Shikimori types
content = content.replace(/\(r\.character as Record<string, any>\)/g, "(r.character as { id: number; name?: string; image?: { original?: string } })");
content = content.replace(/const charData = r\.character as Record<string, any>/g, "const charData = r.character as { id: number; name?: string; image?: { original?: string } }");

// fix addChar
content = content.replace(/const addChar = \(c: KitsuResource \| Record<string, any>\) =>/g, "const addChar = (c: Partial<import('./KitsuTypes').KitsuResource>) =>");

// fix Jikan types
const jikanType = "as { data?: Array<{ mal_id: number; name?: string; images?: { webp?: { image_url: string }; jpg?: { image_url: string } } }> }";
content = content.replace(/const jikanData = \(await jikanSearchRes\.json\(\)\) as Record<string, unknown>/g, "const jikanData = (await jikanSearchRes.json()) " + jikanType);

content = content.replace(/;\(\(jikanData\.data as Record<string, any>\[\]\) \|\| \[\]\)\.forEach\(\n              \(entry: Record<string, any>\) => \{/g, ";(jikanData.data || []).forEach(\n              (entry: NonNullable<NonNullable<typeof jikanData['data']>[0]>) => {");

fs.writeFileSync(path, content);
