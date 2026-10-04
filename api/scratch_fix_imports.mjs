import { Project } from 'ts-morph';

const project = new Project({ tsConfigFilePath: 'tsconfig.json' });

const replaceImports = {
  'ObtenerListaBiblioteca': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'ObtenerColumnasBiblioteca': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'GuardarColumnaBiblioteca': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'QuitarColumnaGuardada': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'GenerarInviteColumna': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'AceptarInviteColumna': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'CrearColumnaBiblioteca': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'ActualizarColumnaBiblioteca': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'EliminarColumnaBiblioteca': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'VerificarColaborador': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'ToggleFavoritoBiblioteca': '../../application/usecases/biblioteca/BibliotecaUseCases',
  'CrearPublicacionFeed': '../../application/usecases/feed/FeedUseCases',
  'EliminarFeedResena': '../../application/usecases/feed/FeedUseCases',
  'EliminarPublicacionFeed': '../../application/usecases/feed/FeedUseCases',
  'ToggleLikePublicacion': '../../application/usecases/feed/FeedUseCases',
  'ObtenerComentarios': '../../application/usecases/feed/FeedUseCases',
  'ObtenerComentariosPaginados': '../../application/usecases/feed/FeedUseCases',
  'CrearComentario': '../../application/usecases/feed/FeedUseCases',
  'EliminarComentario': '../../application/usecases/feed/FeedUseCases',
  'ListarNotificaciones': '../../application/usecases/notificacion/NotificacionUseCases',
  'MarcarTodasLeidas': '../../application/usecases/notificacion/NotificacionUseCases',
  'MarcarLeida': '../../application/usecases/notificacion/NotificacionUseCases',
  'ObtenerResenasRecientes': '../../application/usecases/resena/ResenaUseCasesPrisma',
  'BuscarResenas': '../../application/usecases/resena/ResenaUseCasesPrisma',
  'ObtenerResenasPorAnime': '../../application/usecases/resena/ResenaUseCasesPrisma',
  'ObtenerResenasPorUsuario': '../../application/usecases/resena/ResenaUseCasesPrisma',
  'CrearResenaPersonaje': '../../application/usecases/contenido/CrearResenaPersonaje',
  'ComprobarBloqueo': '../../application/usecases/usuario/Bloqueos',
  'BloquearUsuario': '../../application/usecases/usuario/Bloqueos',
  'DesbloquearUsuario': '../../application/usecases/usuario/Bloqueos',
  'ListarBloqueados': '../../application/usecases/usuario/Bloqueos',
  'IAnimeService': '../../application/services/anime/IAnimeService',
};

const controllers = project.getSourceFiles('src/presentation/controllers/**/*.ts');

for (const sourceFile of controllers) {
  const imports = sourceFile.getImportDeclarations();
  for (const imp of imports) {
    for (const named of imp.getNamedImports()) {
      const name = named.getName();
      if (replaceImports[name]) {
        // change module specifier
        imp.setModuleSpecifier(replaceImports[name]);
      }
    }
  }
  sourceFile.saveSync();
}

// Fix PrismaComunidadRepository roles
const repoFile = project.getSourceFile('src/infrastructure/repositories/PrismaComunidadRepository.ts');
if (repoFile) {
  const code = repoFile.getFullText();
  const fixed = code.replace(/roles: true/g, 'rol: true');
  repoFile.replaceWithText(fixed);
  repoFile.saveSync();
}

// Fix IComunidadRepository property vs method bug in controllers
const comCtrl = project.getSourceFile('src/presentation/controllers/ComunidadController.ts');
if (comCtrl) {
  const code = comCtrl.getFullText();
  let fixed = code.replace(/this\.comunidadDataService\.listarSolicitudes/g, 'this.listarSolicitudesUseCase.execute');
  fixed = fixed.replace(/this\.comunidadDataService\.responderSolicitud/g, 'this.responderSolicitudUseCase.execute');
  comCtrl.replaceWithText(fixed);
  comCtrl.saveSync();
}

console.log('Imports fixed');
