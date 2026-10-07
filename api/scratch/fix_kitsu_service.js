const fs = require('fs');

const pathService = 'src/infrastructure/external/kitsu/KitsuService.ts';
let contentService = fs.readFileSync(pathService, 'utf8');

// IAnimeExternalService expects AnimeDetalleDTO
// Replace the promise type in KitsuService

contentService = contentService.replace(/async obtenerDetalle\(externalId: string\) \{/g, "async obtenerDetalle(externalId: string): Promise<import('../../../application/dto/anime/AnimeDetalleDTO').AnimeDetalleDTO> {");
contentService = contentService.replace(/async obtenerDetalleManga\(externalId: string\) \{/g, "async obtenerDetalleManga(externalId: string): Promise<import('../../../application/dto/anime/AnimeDetalleDTO').AnimeDetalleDTO> {");

fs.writeFileSync(pathService, contentService);
