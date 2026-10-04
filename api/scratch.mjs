import { readFileSync, writeFileSync } from 'fs';
import { Project, SyntaxKind } from 'ts-morph';

const project = new Project({
  tsConfigFilePath: 'tsconfig.json'
});

const sourceFiles = project.getSourceFiles('src/presentation/controllers/**/*.ts');

const specialTypes = {
  'comunidadDataService': { type: 'IComunidadRepository', path: '../../domain/repositories/IComunidadRepository' },
  'usuarioDataService': { type: 'IUsuarioRepository', path: '../../domain/repositories/IUsuarioRepository' },
  'animeDataService': { type: 'IAnimeRepository', path: '../../domain/repositories/IAnimeRepository' },
  'resenaDataService': { type: 'IResenaRepository', path: '../../domain/repositories/IResenaRepository' },
  'listaMangaDataService': { type: 'IListaMangaRepository', path: '../../domain/repositories/IListaMangaRepository' },
  'coleccionDataService': { type: 'IColeccionRepository', path: '../../domain/repositories/IColeccionRepository' },
  'noticiaDataService': { type: 'INoticiaRepository', path: '../../domain/repositories/INoticiaRepository' },
  'plantillaDataService': { type: 'IPlantillaRepository', path: '../../domain/repositories/IPlantillaRepository' },
  'recordatorioDataService': { type: 'IRecordatorioRepository', path: '../../domain/repositories/IRecordatorioRepository' },
  'reporteDataService': { type: 'IReporteRepository', path: '../../domain/repositories/IReporteRepository' },
  'merchandisingDataService': { type: 'IMerchandisingRepository', path: '../../domain/repositories/IMerchandisingRepository' },
  'notificacionDataService': { type: 'INotificacionRepository', path: '../../domain/repositories/INotificacionRepository' },
  'animeService': { type: 'IAnimeService', path: '../../application/services/anime/IAnimeService' },
  'logrosUseCases': { type: 'LogrosUseCases', path: '../../application/usecases/logros/LogrosUseCases' },
  'animeCache': { type: 'any', path: null },
  'obtenerFeed': { type: 'ObtenerFeed', path: '../../application/usecases/feed/ObtenerFeed' },
  'crearPublicacionFeed': { type: 'CrearPublicacionFeed', path: '../../application/usecases/feed/CrearPublicacionFeed' },
  'eliminarPublicacionFeed': { type: 'EliminarPublicacionFeed', path: '../../application/usecases/feed/EliminarPublicacionFeed' },
  'eliminarFeedResena': { type: 'EliminarFeedResena', path: '../../application/usecases/feed/EliminarFeedResena' },
  'toggleLikePublicacion': { type: 'ToggleLikePublicacion', path: '../../application/usecases/feed/ToggleLikePublicacion' },
  'obtenerComentarios': { type: 'ObtenerComentarios', path: '../../application/usecases/feed/ObtenerComentarios' },
  'crearComentario': { type: 'CrearComentario', path: '../../application/usecases/feed/CrearComentario' },
  'eliminarComentario': { type: 'EliminarComentario', path: '../../application/usecases/feed/EliminarComentario' },
  'obtenerComentariosPaginados': { type: 'ObtenerComentariosPaginados', path: '../../application/usecases/feed/ObtenerComentariosPaginados' },
  'buscarComunidades': { type: 'BuscarComunidades', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'listarPublicacionesComunidadDirecto': { type: 'ListarPublicacionesComunidadDirecto', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'crearPublicacionComunidad': { type: 'CrearPublicacionComunidad', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'eliminarPublicacionComunidad': { type: 'EliminarPublicacionComunidad', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'editarPublicacionComunidad': { type: 'EditarPublicacionComunidad', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'votarEncuestaComunidad': { type: 'VotarEncuestaComunidad', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'listarMiembrosComunidad': { type: 'ListarMiembrosComunidad', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'expulsarMiembroUseCase': { type: 'ExpulsarMiembro', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'cambiarRolMiembro': { type: 'CambiarRolMiembro', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'comentarPublicacionComunidad': { type: 'ComentarPublicacionComunidad', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'unirseComunidad': { type: 'UnirseComunidad', path: '../../application/usecases/comunidad/ComunidadUseCases' },
  'comprobarBloqueo': { type: 'ComprobarBloqueo', path: '../../application/usecases/usuario/ComprobarBloqueo' },
  'actualizarPerfil': { type: 'ActualizarPerfil', path: '../../application/usecases/usuario/ActualizarPerfil' },
  'eliminarCuentaUseCase': { type: 'EliminarCuenta', path: '../../application/usecases/usuario/EliminarCuenta' },
  'toggleSeguirUseCase': { type: 'ToggleSeguir', path: '../../application/usecases/usuario/ToggleSeguir' },
  'bloquearUsuario': { type: 'BloquearUsuario', path: '../../application/usecases/usuario/BloquearUsuario' },
  'desbloquearUsuario': { type: 'DesbloquearUsuario', path: '../../application/usecases/usuario/DesbloquearUsuario' },
  'listarBloqueados': { type: 'ListarBloqueados', path: '../../application/usecases/usuario/ListarBloqueados' },
  'obtenerResenasRecientes': { type: 'ObtenerResenasRecientes', path: '../../application/usecases/resena/ObtenerResenasRecientes' },
  'buscarResenas': { type: 'BuscarResenas', path: '../../application/usecases/resena/BuscarResenas' },
  'obtenerResenasPorAnime': { type: 'ObtenerResenasPorAnime', path: '../../application/usecases/resena/ObtenerResenasPorAnime' },
  'obtenerResenasPorUsuario': { type: 'ObtenerResenasPorUsuario', path: '../../application/usecases/resena/ObtenerResenasPorUsuario' },
  'obtenerDetalleAnime': { type: 'ObtenerDetalleAnime', path: '../../application/usecases/anime/ObtenerDetalleAnime' },
  'crearResena': { type: 'CrearResena', path: '../../application/usecases/resena/CrearResena' },
  'crearResenaPersonaje': { type: 'CrearResenaPersonaje', path: '../../application/usecases/resena/CrearResenaPersonaje' },
  'eliminarResena': { type: 'EliminarResena', path: '../../application/usecases/resena/EliminarResena' },
  'editarResena': { type: 'EditarResena', path: '../../application/usecases/resena/EditarResena' },
  'toggleLikeResena': { type: 'ToggleLikeResena', path: '../../application/usecases/resena/ToggleLikeResena' },
  'crearReporte': { type: 'CrearReporte', path: '../../application/usecases/reporte/CrearReporte' },
  'listarReportes': { type: 'ListarReportes', path: '../../application/usecases/reporte/ListarReportes' },
  'resolverReporte': { type: 'ResolverReporte', path: '../../application/usecases/reporte/ResolverReporte' },
  'obtenerRanking': { type: 'ObtenerRanking', path: '../../application/usecases/ranking/ObtenerRanking' },
  'listarNotificaciones': { type: 'ListarNotificaciones', path: '../../application/usecases/notificacion/ListarNotificaciones' },
  'marcarTodasLeidasUseCase': { type: 'MarcarTodasLeidas', path: '../../application/usecases/notificacion/MarcarTodasLeidas' },
  'marcarLeidaUseCase': { type: 'MarcarLeida', path: '../../application/usecases/notificacion/MarcarLeida' },
  'buscarColecciones': { type: 'BuscarColecciones', path: '../../application/usecases/coleccion/BuscarColecciones' },
  'obtenerListaBiblioteca': { type: 'ObtenerListaBiblioteca', path: '../../application/usecases/biblioteca/ObtenerListaBiblioteca' },
  'obtenerColumnasBiblioteca': { type: 'ObtenerColumnasBiblioteca', path: '../../application/usecases/biblioteca/ObtenerColumnasBiblioteca' },
  'guardarColumnaBiblioteca': { type: 'GuardarColumnaBiblioteca', path: '../../application/usecases/biblioteca/GuardarColumnaBiblioteca' },
  'quitarColumnaGuardadaUseCase': { type: 'QuitarColumnaGuardada', path: '../../application/usecases/biblioteca/QuitarColumnaGuardada' },
  'generarInviteColumna': { type: 'GenerarInviteColumna', path: '../../application/usecases/biblioteca/GenerarInviteColumna' },
  'aceptarInviteColumna': { type: 'AceptarInviteColumna', path: '../../application/usecases/biblioteca/AceptarInviteColumna' },
  'crearColumnaBiblioteca': { type: 'CrearColumnaBiblioteca', path: '../../application/usecases/biblioteca/CrearColumnaBiblioteca' },
  'actualizarColumnaBiblioteca': { type: 'ActualizarColumnaBiblioteca', path: '../../application/usecases/biblioteca/ActualizarColumnaBiblioteca' },
  'eliminarColumnaBiblioteca': { type: 'EliminarColumnaBiblioteca', path: '../../application/usecases/biblioteca/EliminarColumnaBiblioteca' },
  'verificarColaborador': { type: 'VerificarColaborador', path: '../../application/usecases/biblioteca/VerificarColaborador' },
  'agregarALista': { type: 'AgregarALista', path: '../../application/usecases/biblioteca/AgregarALista' },
  'eliminarDeLista': { type: 'EliminarDeLista', path: '../../application/usecases/biblioteca/EliminarDeLista' },
  'toggleFavoritoBiblioteca': { type: 'ToggleFavoritoBiblioteca', path: '../../application/usecases/biblioteca/ToggleFavoritoBiblioteca' },
  'buscarAnimes': { type: 'BuscarAnimes', path: '../../application/usecases/anime/BuscarAnimes' }
};

for (const sourceFile of sourceFiles) {
  const classes = sourceFile.getClasses();
  let modified = false;

  for (const cls of classes) {
    const constructors = cls.getConstructors();
    for (const ctor of constructors) {
      const params = ctor.getParameters();
      for (const param of params) {
        if (param.getTypeNode()?.getText() === 'any') {
          const name = param.getName();
          let typeName = 'any';
          let importPath = null;
          
          if (specialTypes[name]) {
            typeName = specialTypes[name].type;
            importPath = specialTypes[name].path;
          }

          if (typeName !== 'any') {
            param.setType(typeName);
            modified = true;
            if (importPath) {
              const existingImport = sourceFile.getImportDeclaration(decl => decl.getModuleSpecifierValue() === importPath);
              if (existingImport) {
                const hasNamed = existingImport.getNamedImports().some(n => n.getName() === typeName);
                if (!hasNamed && existingImport.getDefaultImport()?.getText() !== typeName) {
                  existingImport.addNamedImport(typeName);
                }
              } else {
                sourceFile.addImportDeclaration({
                  namedImports: [typeName],
                  moduleSpecifier: importPath
                });
              }
            }
          }
        }
      }
    }
  }

  if (modified) {
    sourceFile.saveSync();
  }
}

console.log('Controllers typed!');
