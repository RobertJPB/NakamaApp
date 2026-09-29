const fs = require('fs');
const path = require('path');

const kitsuDir = path.join(__dirname, '../../src/infrastructure/external/kitsu');
const sourceFile = path.join(kitsuDir, 'KitsuService.ts');

let content = fs.readFileSync(sourceFile, 'utf8');

// Extract getMalScoreForKitsuId, translateText, franquiciaBase
const utilsFile = path.join(kitsuDir, 'KitsuUtils.ts');
let utilsContent = `import { crearCacheConRespaldoRedis } from '../../services/RedisCache'\n\n`;

const malScoreRegex = /const MAL_CACHE_TTL_MS[\s\S]*?async function getMalScoreForKitsuId[\s\S]*?\}\n/m;
const matchMal = content.match(malScoreRegex);
if(matchMal) {
  utilsContent += `const KITSU_URL = 'https://kitsu.io/api/edge'\n`;
  utilsContent += matchMal[0].replace('async function getMalScoreForKitsuId', 'export async function getMalScoreForKitsuId');
  content = content.replace(malScoreRegex, '');
}

const translateRegex = /export async function translateText[\s\S]*?\}\n/m;
const matchTranslate = content.match(translateRegex);
if(matchTranslate) {
  utilsContent += matchTranslate[0];
  content = content.replace(translateRegex, '');
}

const franquiciaRegex = /function franquiciaBase[\s\S]*?\}\n/m;
const matchFranquicia = content.match(franquiciaRegex);
if(matchFranquicia) {
  utilsContent += matchFranquicia[0].replace('function franquiciaBase', 'export function franquiciaBase');
  content = content.replace(franquiciaRegex, '');
}

fs.writeFileSync(utilsFile, utilsContent, 'utf8');

// Create KitsuApiClient.ts
const apiClientFile = path.join(kitsuDir, 'KitsuApiClient.ts');
let apiClientContent = `const KITSU_URL = 'https://kitsu.io/api/edge'\n\nexport class KitsuApiClient {\n`;
apiClientContent += `  async fetchKitsu(endpoint: string) {\n    const url = \`\${KITSU_URL}\${endpoint}\`\n    const res = await fetch(url, {\n      headers: {\n        Accept: 'application/vnd.api+json',\n        'Content-Type': 'application/vnd.api+json',\n      },\n    })\n    if (!res.ok) throw new Error(\`Kitsu API error: \${res.status} - \${res.statusText}\`)\n    return (await res.json()) as any\n  }\n\n`;
apiClientContent += `  async fetchKitsuPaginated(baseEndpoint: string, limitRequerido: number, offsetInicial: number) {\n    const promises = []\n    let fetched = 0\n    let currentOffset = offsetInicial\n    const separator = baseEndpoint.includes('?') ? '&' : '?'\n    while (fetched < limitRequerido) {\n      const take = Math.min(20, limitRequerido - fetched)\n      const url = \`\${baseEndpoint}\${separator}page[limit]=\${take}&page[offset]=\${currentOffset}\`\n      promises.push(this.fetchKitsu(url))\n      fetched += take\n      currentOffset += take\n    }\n    const results = await Promise.all(promises)\n    return results.flatMap((r) => r.data)\n  }\n}\n`;

fs.writeFileSync(apiClientFile, apiClientContent, 'utf8');

// Update KitsuService
content = `import { KitsuApiClient } from './KitsuApiClient'\nimport { getMalScoreForKitsuId, translateText, franquiciaBase } from './KitsuUtils'\n` + content;

content = content.replace(/private async fetchKitsu[\s\S]*?as any\n  }/m, '');
content = content.replace(/private async fetchKitsuPaginated[\s\S]*?return results.flatMap\(\(r\) => r\.data\)\n  }/m, '');

// add apiClient property
content = content.replace('export class KitsuService implements IAnimeExternalService {', 'export class KitsuService implements IAnimeExternalService {\n  private apiClient = new KitsuApiClient()');

// replace this.fetchKitsu with this.apiClient.fetchKitsu
content = content.replace(/this\.fetchKitsu/g, 'this.apiClient.fetchKitsu');
content = content.replace(/this\.fetchKitsuPaginated/g, 'this.apiClient.fetchKitsuPaginated');
content = content.replace(/const KITSU_URL = 'https:\/\/kitsu\.io\/api\/edge'/g, '');

fs.writeFileSync(sourceFile, content, 'utf8');
console.log('Refactoring complete');
