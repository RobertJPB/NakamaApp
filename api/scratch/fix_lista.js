const fs = require('fs');

const pathDomain = 'src/domain/repositories/IListaRepository.ts';
let domain = fs.readFileSync(pathDomain, 'utf8');
domain = domain.replace(/export interface EntradaLista \{[\s\S]*?\}\n\n/g, "import { ListaItemDTO } from '../../application/dto/biblioteca/ListaItemDTO'\n\n");
domain = domain.replace(/EntradaLista/g, "ListaItemDTO");
fs.writeFileSync(pathDomain, domain);

const pathRepo = 'src/infrastructure/repositories/PrismaListaRepository.ts';
let repo = fs.readFileSync(pathRepo, 'utf8');
repo = repo.replace(/import \{ IListaRepository, EntradaLista \} from '\.\.\/\.\.\/domain\/repositories\/IListaRepository'/g, "import { IListaRepository } from '../../domain/repositories/IListaRepository'\nimport { ListaItemDTO } from '../../application/dto/biblioteca/ListaItemDTO'\nimport { ListaMapper } from '../mappers/ListaMapper'");
repo = repo.replace(/EntradaLista/g, "ListaItemDTO");
// replace mapear function with ListaMapper.toDTO
repo = repo.replace(/  private mapear\(raw: any\): ListaItemDTO \{[\s\S]*?\}\n\n/g, "");
repo = repo.replace(/this\.mapear/g, "ListaMapper.toDTO");
fs.writeFileSync(pathRepo, repo);

const pathTest = 'src/__tests__/Biblioteca.test.ts';
if (fs.existsSync(pathTest)) {
    let test = fs.readFileSync(pathTest, 'utf8');
    test = test.replace(/import \{ IListaRepository, EntradaLista \} from '\.\.\/domain\/repositories\/IListaRepository'/g, "import { IListaRepository } from '../domain/repositories/IListaRepository'\nimport { ListaItemDTO } from '../application/dto/biblioteca/ListaItemDTO'");
    test = test.replace(/EntradaLista/g, "ListaItemDTO");
    fs.writeFileSync(pathTest, test);
}
