const fs = require('fs');

const pathRepo = 'src/infrastructure/repositories/PrismaResenaRepository.ts';
let repo = fs.readFileSync(pathRepo, 'utf8');

repo = repo.replace(/import \{ Resena, ResenaFeedDTO, ResenaCardDTO \} from '\.\.\/\.\.\/domain\/entities\/Resena'/g, "import { Resena, ResenaFeedDTO, ResenaCardDTO } from '../../domain/entities/Resena'\nimport { ResenaMapper } from '../mappers/ResenaMapper'");

// replace mapear function
repo = repo.replace(/  \/\/ eslint-disable-next-line @typescript-eslint\/no-explicit-any\n  private mapear\(raw: any\): ResenaCardDTO \{[\s\S]*?\}\n\n/g, "");

// replace this.mapear(raw)
repo = repo.replace(/this\.mapear/g, "ResenaMapper.toDTO");

fs.writeFileSync(pathRepo, repo);
