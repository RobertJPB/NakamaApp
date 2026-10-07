const fs=require('fs');
let content=fs.readFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/repositories/PrismaAnimeRepository.ts', 'utf8');

content = content.replace(
  "import { Anime } from '../../domain/entities/Anime'",
  "import { Anime } from '../../domain/entities/Anime'\nimport { Prisma, Anime as PrismaAnime } from '@prisma/client'"
);

content = content.replace(/private mapear\(raw: any\): Anime \{/, 'private mapear(raw: PrismaAnime): Anime {');
content = content.replace(/const where: any = \{\}/, 'const where: Prisma.AnimeWhereInput = {}');
content = content.replace(/const animeMap = new Map<string, any>\(animes\.map\(\(a: any\) => \[a\.id, a\]\)\)/g, 'const animeMap = new Map<string, Anime>(animes.map((a) => [a.id, a]))');
content = content.replace(/\.filter\(\(r: any\) => r\.anime\)/g, '.filter((r) => r.anime)');
content = content.replace(/const dbMap = new Map\(dbAnimes\.map\(\(a: any\) => \[a\.externalId, a\.calificacionPromedio\]\)\)/, 'const dbMap = new Map(dbAnimes.map((a) => [a.externalId, a.calificacionPromedio]))');
content = content.replace(/;\(a as any\)\.calificacionPromedio = Number\(dbMap\.get\(a\.externalId\)\)/, 'Object.assign(a, { calificacionPromedio: Number(dbMap.get(a.externalId)) })');
content = content.replace(/return animes\.map\(\(a: any\) => a\.externalId\)\.filter\(Boolean\) as string\[\]/, 'return animes.map((a) => a.externalId).filter((id): id is string => Boolean(id))');

fs.writeFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/repositories/PrismaAnimeRepository.ts', content);
