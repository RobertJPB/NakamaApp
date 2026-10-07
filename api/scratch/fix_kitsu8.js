const fs=require('fs');
let content=fs.readFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', 'utf8');

// Update jikanData type to include webp and name
const jikanType = "const jikanData = (await jikanRes.json()) as { data?: Array<{ character?: { mal_id: number; name?: string; images?: { jpg?: { image_url: string }; webp?: { image_url: string } } } }> }";
content = content.replace(/const jikanData = \(await jikanRes\.json\(\)\) as \{ data\?: Array<\{ character\?: \{ mal_id: number; images\?: \{ jpg\?: \{ image_url: string \} \} \} \}> \}/, jikanType);

// Fix the filter entry type
content = content.replace(/\(entry: Record<string, any>\) =>/g, "(entry: NonNullable<NonNullable<typeof jikanData['data']>[0]>) =>");

// Fix the forEach entry type
content = content.replace(/jikanChars\.forEach\(\(entry: \{ character: \{ mal_id: number; name\?: string; images\?: \{ jpg\?: \{ image_url: string; webp\?: \{ image_url: string; \}; \}; \}; \} \}\) => \{/g, "jikanChars.forEach((entry) => {\nif(!entry.character) return;");

fs.writeFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', content);
