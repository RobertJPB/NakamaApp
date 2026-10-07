const fs=require('fs');
let content=fs.readFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', 'utf8');

content = content.replace(/\(manga: import\('\.\/KitsuTypes'\)\.KitsuResource\)/g, "(manga: import('./KitsuTypes').KitsuResource & { externalId?: string; estadoPublicacion?: string; capitulos?: number; tipo?: string })");
content = content.replace(/\(p: Partial<import\('\.\.\/\.\.\/\.\.\/domain\/entities\/Anime'\)\.PersonajeAnime>\)/g, "(p: { externalId: string; nombre: string; rol: string; imagenUrl: string | null; descripcion: string | null })");

content = content.replace(/import\('\.\/KitsuTypes'\)\.KitsuResource/g, "import('./KitsuTypes').KitsuResource");

// And for the typescript errors on characters:
content = content.replace(/entry\.character\?\.mal_id/g, "(entry.character as any)?.mal_id"); // no wait, let's cast entry safely.
content = content.replace(/\(entry: NonNullable<NonNullable<typeof jikanData\['data'\]>\[0\]>\)/g, "(entry: { character?: { mal_id: number; name?: string; images?: { jpg?: { image_url: string; webp?: { image_url: string } } } } })");
content = content.replace(/\(entry: \{ id: number; name: string; image\?: \{ original: string \} \}\)/g, "(entry: { character?: { id: number; name: string; image?: { original: string } } })");

content = content.replace(/const mappingData = \(await mappingRes\.json\(\)\) as \{ data\?: import\('\.\/KitsuTypes'\)\.KitsuResource\[\] \}/g, "const mappingData = (await mappingRes.json()) as { data?: import('./KitsuTypes').KitsuResource[] }");

fs.writeFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', content);
