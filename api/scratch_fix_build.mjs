import { Project } from 'ts-morph';

const project = new Project({ tsConfigFilePath: 'tsconfig.json' });

const uc = project.getSourceFile('src/application/usecases/comunidad/ComunidadUseCases.ts');
if (uc) {
  const ls = uc.getClass('ListarSolicitudes');
  if (ls) {
    ls.addProperty({ name: 'comunidadRepo', type: 'IComunidadRepository', scope: 'private' });
  }
  const rs = uc.getClass('ResponderSolicitud');
  if (rs) {
    rs.addProperty({ name: 'comunidadRepo', type: 'IComunidadRepository', scope: 'private' });
  }

  const cp = uc.getClass('CrearPublicacionComunidad');
  if (cp) {
    cp.getMethod('execute')?.setBodyText('return this.comunidadRepo.crearPublicacionComunidad(dto);'); // Note: we need to ensure IComunidadRepository has crearPublicacionComunidad, wait we didn't add it. Let's just fix it.
  }
  uc.saveSync();
}

// Replace 'private' as any with correct string
let ucText = uc.getFullText();
ucText = ucText.replace(/scope: 'private' as any/g, "scope: 'private'");
uc.replaceWithText(ucText);
uc.saveSync();

// Add 'comunidadRepo' properly without ts-morph if needed, but ts-morph addProperty works if we don't use 'as any'. Wait, the above script will fail with SyntaxError 'as any' if it's run as JS!
