const fs = require('fs');

const path = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/external/kitsu/KitsuUtils.ts';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/crearCacheConRespaldoRedis<string, any>\(/g, "crearCacheConRespaldoRedis<string, unknown>(");

content = content.replace(/const mappingData = \(await mappingRes\.json\(\)\) as any/g, "const mappingData = (await mappingRes.json()) as { data?: Array<{ attributes?: { externalId?: string } }> }");
content = content.replace(/const jikanData = \(await jikanRes\.json\(\)\) as any/g, "const jikanData = (await jikanRes.json()) as { data?: { score?: number } }");

// gtx translation
content = content.replace(/const data = \(await res\.json\(\)\) as any\n      const raw: string = data\[0\]\.map\(\(item: any\) => item\[0\]\)\.join\(''\)/g, "const data = (await res.json()) as Array<Array<[string, ...unknown[]]>>\n      const raw: string = data[0].map((item: [string, ...unknown[]]) => item[0]).join('')");

// clients5
content = content.replace(/const data = \(await res\.json\(\)\) as any\n      const clean = data\[0\]\[0\]/g, "const data = (await res.json()) as Array<Array<string>>\n      const clean = data[0][0]");

// MyMemory
content = content.replace(/const data = \(await res\.json\(\)\) as any\n      const t = data\.responseData\?\.translatedText/g, "const data = (await res.json()) as { responseData?: { translatedText?: string } }\n      const t = data.responseData?.translatedText");

// LibreTranslate
content = content.replace(/const data = \(await res\.json\(\)\) as any\n        const translated = data\.translatedText/g, "const data = (await res.json()) as { translatedText?: string }\n        const translated = data.translatedText");

fs.writeFileSync(path, content);
