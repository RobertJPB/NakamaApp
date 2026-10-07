const fs = require('fs');

const path = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuApiClient.ts';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/return \(await res\.json\(\)\) as any/g, "return (await res.json()) as import('./KitsuTypes').KitsuPaginatedResponse | import('./KitsuTypes').KitsuResponse");
content = content.replace(/Promise<\{ data: any\[\]; meta: \{ count: number \}; included\?: any\[\] \}>/g, "Promise<{ data: import('./KitsuTypes').KitsuResource[]; meta: { count: number }; included?: import('./KitsuTypes').KitsuResource[] }>");

fs.writeFileSync(path, content);
