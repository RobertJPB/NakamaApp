const fs = require('fs');

const path = 'src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts';
let content = fs.readFileSync(path, 'utf8');

// fix cached as unknown
content = content.replace(/return cached as unknown \/\/ will fix manually below/g, "return cached as Partial<import('../../../domain/entities/Anime').Anime>[]");

// fix pool is of type unknown
content = content.replace(/const pool = await this.obtenerPoolPorGenero/g, "const pool: Partial<import('../../../domain/entities/Anime').Anime>[] = await this.obtenerPoolPorGenero");

fs.writeFileSync(path, content);
