const fs=require('fs');
let content=fs.readFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', 'utf8');

// The replacement for mapped types
content = content.replace(/\(manga: Record<string, any>\)/g, "(manga: import('./KitsuTypes').KitsuResource)");
content = content.replace(/\(inc: Record<string, any>\)/g, "(inc: import('./KitsuTypes').KitsuResource)");
content = content.replace(/\(cat: Record<string, any>\)/g, "(cat: import('./KitsuTypes').KitsuResource)");
content = content.replace(/\(char: Record<string, any>\)/g, "(char: import('./KitsuTypes').KitsuResource)");
content = content.replace(/\(p: Record<string, any>\)/g, "(p: Partial<import('../../../domain/entities/Anime').PersonajeAnime>)");
content = content.replace(/\(m: Record<string, any>\)/g, "(m: import('./KitsuTypes').KitsuResource)");
content = content.replace(/\(rel: Record<string, any>\)/g, "(rel: import('./KitsuTypes').KitsuResource)");

content = content.replace(/const jikanData = \(await jikanRes\.json\(\)\) as any/, "const jikanData = (await jikanRes.json()) as { data?: Array<{ character?: { mal_id: number; images?: { jpg?: { image_url: string } } } }> }");
content = content.replace(/\(entry: Record<string, any>\) =>\s+entry\.character\?.mal_id/g, "(entry: NonNullable<NonNullable<typeof jikanData['data']>[0]>) => entry.character?.mal_id");
content = content.replace(/jikanChars\.forEach\(\(entry: Record<string, any>\)/g, "jikanChars.forEach((entry: NonNullable<NonNullable<typeof jikanData['data']>[0]>)");

content = content.replace(/shikiChars\.forEach\(\(entry: Record<string, any>\)/g, "shikiChars.forEach((entry: { id: number; name: string; image?: { original: string } })");

content = content.replace(/const mappingData = \(await mappingRes\.json\(\)\) as any/, "const mappingData = (await mappingRes.json()) as { data?: import('./KitsuTypes').KitsuResource[] }");

content = content.replace(/const resultado: any\[\] = \[\]/, "const resultado: { anime: Partial<import('../../../domain/entities/Anime').Anime>, score: number, rank: number }[] = []");
content = content.replace(/resultado\.map\(\(entry: Record<string, any>\) => entry\.anime\)/, "resultado.map((entry) => entry.anime)");

content = content.replace(/;\(animeMapping as any\)\.traducido = true/g, "Object.assign(animeMapping, { traducido: true })");
content = content.replace(/;\(animeMapping as any\)\.traducido = false/g, "Object.assign(animeMapping, { traducido: false })");
content = content.replace(/if \(\(animeMapping as any\)\.traducido !== false\)/g, "if ((animeMapping as Partial<import('../../../domain/entities/Anime').Anime> & { traducido?: boolean }).traducido !== false)");

fs.writeFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', content);
