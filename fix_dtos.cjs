const fs = require('fs');
const file1 = './api/src/infrastructure/container/services.ts';
let content1 = fs.readFileSync(file1, 'utf8');
content1 = content1.replace(/AnimeDetalleCompletoDTO/, 'AnimeDetalleDTO');
fs.writeFileSync(file1, content1);

const file2 = './api/src/application/usecases/biblioteca/BibliotecaUseCases.ts';
let content2 = fs.readFileSync(file2, 'utf8');
content2 = content2.replace(/\.\.\/dto\/biblioteca\/ListaItemDTO/, '../../../domain/types/ListaItemDTO');
fs.writeFileSync(file2, content2);

const file3 = './api/src/application/usecases/biblioteca/AgregarALista.ts';
let content3 = fs.readFileSync(file3, 'utf8');
content3 = content3.replace(/resultadosLogros\.filter\(Boolean\) as any/, 'resultadosLogros.filter(Boolean) as LogroDTO[]');
fs.writeFileSync(file3, content3);
