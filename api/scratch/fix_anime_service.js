const fs = require('fs');
const path = 'src/application/interfaces/IAnimeExternalService.ts';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/import \{ Anime \} from '\.\.\/\.\.\/domain\/entities\/Anime'/, "import { Anime } from '../../domain/entities/Anime'\nimport { AnimeDetalleDTO } from '../dto/anime/AnimeDetalleDTO'");

content = content.replace(/Promise<\{\n    anime: Partial<Anime>\n    generos\?: string\[\]\n    personajes: import\('\.\.\/\.\.\/infrastructure\/external\/kitsu\/KitsuTypes'\)\.PersonajeAnimeType\[\]\n  \}>/g, 'Promise<AnimeDetalleDTO>');

content = content.replace(/Promise<\{\n    manga: Partial<Anime>\n    generos\?: string\[\]\n    personajes: import\('\.\.\/\.\.\/infrastructure\/external\/kitsu\/KitsuTypes'\)\.PersonajeAnimeType\[\]\n  \}>/g, 'Promise<AnimeDetalleDTO>');

fs.writeFileSync(path, content);
