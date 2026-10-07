const fs = require('fs');

const pathChars = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts';
let charsContent = fs.readFileSync(pathChars, 'utf8');

charsContent = charsContent.replace(/as any\)\?\.original/g, "as { original?: string; large?: string })?.original");
charsContent = charsContent.replace(/as any\)\?\.large/g, "as { original?: string; large?: string })?.large");

fs.writeFileSync(pathChars, charsContent);
