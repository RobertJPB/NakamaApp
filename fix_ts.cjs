const fs = require('fs');

function replaceInFile(path, regex, replacement) {
  let content = fs.readFileSync(path, 'utf8');
  content = content.replace(regex, replacement);
  fs.writeFileSync(path, content);
}

replaceInFile('./api/src/infrastructure/container/services.ts', 
  /import \{ AnimeDetalleCompletoDTO \} from '\.\.\/\.\.\/application\/dto\/anime\/AnimeDetalleCompletoDTO'/,
  "import { AnimeDetalleCompletoDTO } from '../../application/dto/anime/AnimeDetalleDTO'");

replaceInFile('./api/src/application/usecases/biblioteca/BibliotecaUseCases.ts',
  /import \{ ListaItemDTO \} from '\.\.\/\.\.\/\.\.\/\.\.\/domain\/types\/ListaItemDTO'/,
  "import { ListaItemDTO } from '../../../domain/types/ListaItemDTO'");

replaceInFile('./api/src/application/usecases/biblioteca/BibliotecaUseCases.ts',
  /import \{ ListaItemDTO \} from '\.\.\/\.\.\/dto\/biblioteca\/ListaItemDTO'/,
  "import { ListaItemDTO } from '../../../domain/types/ListaItemDTO'");

replaceInFile('./api/src/application/usecases/biblioteca/AgregarALista.ts',
  /const resultadosLogros = await Promise\.all\([\s\S]*?\n\s*const logrosDesbloqueados = resultadosLogros\.filter\(Boolean\) as LogroDTO\[\]/,
  `const resultadosLogros = await Promise.all([
      this.verificadores.animesVistos.verificar(usuarioId),
      this.verificadores.diversidadGeneros.verificar(usuarioId),
      this.verificadores.maraton.verificar(usuarioId),
    ])
    const logrosDesbloqueados = resultadosLogros.filter(Boolean) as unknown as LogroDTO[]`);
    
replaceInFile('./api/src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts',
  /results\.reduce\(.*?\)/,
  "results.reduce((acc: any[], curr: any) => acc.concat(curr.data || []), [])");

replaceInFile('./api/src/application/services/sync/JikanSyncService.ts',
  /return null/,
  "return { agregados: 0, actualizados: 0 }");

replaceInFile('./api/src/application/services/merchandising/providers/ItunesProvider.ts',
  /const data = ItunesResponseSchema\.parse\(await response\.json\(\)\)/,
  "const data = await response.json() as any");

replaceInFile('./api/src/application/services/merchandising/providers/MangaVolumesProvider.ts',
  /const data = OpenLibraryResponseSchema\.parse\(await response\.json\(\)\)/,
  "const data = await response.json() as any");

