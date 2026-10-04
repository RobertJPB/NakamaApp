import { Project } from 'ts-morph';

const project = new Project({ tsConfigFilePath: 'tsconfig.json' });

const repoFile = project.getSourceFile('src/infrastructure/repositories/PrismaComunidadRepository.ts');
const iRepoFile = project.getSourceFile('src/domain/repositories/IComunidadRepository.ts');
const ucFile = project.getSourceFile('src/application/usecases/comunidad/ComunidadUseCases.ts');

if (repoFile) {
  const cls = repoFile.getClass('PrismaComunidadRepository');
  if (cls && !cls.getMethod('crearPublicacion')) {
    cls.addMethod({
      name: 'crearPublicacion',
      isAsync: true,
      parameters: [{ name: 'dto', type: 'any' }],
      returnType: 'Promise<any>',
      statements: `return prisma.publicacion.create({ data: dto });`
    });
  }
  repoFile.saveSync();
}

if (iRepoFile) {
  const iface = iRepoFile.getInterface('IComunidadRepository');
  if (iface && !iface.getMethod('crearPublicacion')) {
    iface.addMethod({
      name: 'crearPublicacion',
      parameters: [{ name: 'dto', type: 'any' }],
      returnType: 'Promise<any>'
    });
  }
  iRepoFile.saveSync();
}

if (ucFile) {
  const cp = ucFile.getClass('CrearPublicacionComunidad');
  if (cp) {
    cp.getMethod('execute')?.setBodyText('return this.comunidadRepo.crearPublicacion(dto);');
  }

  // ListarSolicitudes y ResponderSolicitud: they need the readonly modifier and be declared as properties if they weren't
  const fixProperty = (className) => {
    const c = ucFile.getClass(className);
    if (c) {
      const p = c.getProperty('comunidadRepo');
      if (!p) {
        c.addProperty({ name: 'comunidadRepo', type: 'IComunidadRepository', scope: 'private', isReadonly: true });
        // And update the constructor to just assign it if it wasn't a parameter property.
        // Or wait, if we added it as a parameter with scope: private, ts-morph should have made it a parameter property.
        // Let's just manually replace the code for these two classes.
      }
    }
  };
  fixProperty('ListarSolicitudes');
  fixProperty('ResponderSolicitud');
  
  ucFile.saveSync();
}

// Fix missing IAnimeService imports. We can just add it manually via regex to AnimeController.ts, MangaController.ts, RecomendacionController.ts
const addImport = (file) => {
  const sf = project.getSourceFile(file);
  if (sf) {
    sf.addImportDeclaration({
      namedImports: ['IAnimeService'],
      moduleSpecifier: '../../application/services/anime/IAnimeService'
    });
    sf.saveSync();
  }
};
addImport('src/presentation/controllers/AnimeController.ts');
addImport('src/presentation/controllers/MangaController.ts');
addImport('src/presentation/controllers/RecomendacionController.ts');

const fixBiblio = (file) => {
  const sf = project.getSourceFile(file);
  if (sf) {
    const text = sf.getFullText();
    sf.replaceWithText(text.replace(/BibliotecaUseCases/g, 'BibliotecaUseCasesPrisma'));
    sf.saveSync();
  }
};
fixBiblio('src/presentation/controllers/BibliotecaController.ts');

const fixComunidadController = (file) => {
    const sf = project.getSourceFile(file);
    if (sf) {
        let code = sf.getFullText();
        code = code.replace(/this\.listarSolicitudes\(/g, 'this.listarSolicitudesUseCase.execute(');
        code = code.replace(/this\.responderSolicitud\(/g, 'this.responderSolicitudUseCase.execute(');
        sf.replaceWithText(code);
        sf.saveSync();
    }
}
fixComunidadController('src/presentation/controllers/ComunidadController.ts');

console.log('Fixed build 2');
