const fs = require('fs');

const pathAnime = 'src/domain/entities/Anime.ts';
let anime = fs.readFileSync(pathAnime, 'utf8');
anime = anime.replace(/streamingLinks\?: any/g, "streamingLinks?: import('@prisma/client/runtime/library').JsonValue | unknown");
fs.writeFileSync(pathAnime, anime);

const pathRepo = 'src/infrastructure/repositories/PrismaAnimeRepository.ts';
let repo = fs.readFileSync(pathRepo, 'utf8');

repo = repo.replace(/import \{ PrismaClient, Prisma, Anime as PrismaAnime \} from '@prisma\/client'/g, "import { PrismaClient, Prisma, Anime as PrismaAnime } from '@prisma/client'\nimport { AnimeMapper } from '../mappers/AnimeMapper'");

repo = repo.replace(/  private mapear\(raw: any\): Anime \{[\s\S]*?\}\n\n/g, "");
repo = repo.replace(/this\.mapear/g, "AnimeMapper.toDomain");

fs.writeFileSync(pathRepo, repo);
