import { Project } from 'ts-morph';

const project = new Project({
  tsConfigFilePath: 'tsconfig.json'
});

const repoFile = project.getSourceFile('src/infrastructure/repositories/PrismaComunidadRepository.ts');
const iRepoFile = project.getSourceFile('src/domain/repositories/IComunidadRepository.ts');

const methodsToRemove = [
  'unirse',
  'expulsarMiembro',
  'cambiarRol'
  // 'responderSolicitud' -> is it in ComunidadUseCases?
];

if (repoFile) {
  const cls = repoFile.getClass('PrismaComunidadRepository');
  if (cls) {
    for (const name of methodsToRemove) {
      const method = cls.getMethod(name);
      if (method) {
        method.remove();
      }
    }
  }
  repoFile.saveSync();
}

if (iRepoFile) {
  const iface = iRepoFile.getInterface('IComunidadRepository');
  if (iface) {
    for (const name of methodsToRemove) {
      const method = iface.getMethod(name);
      if (method) {
        method.remove();
      }
    }
  }
  iRepoFile.saveSync();
}

// Let's also check if `crearPublicacionComunidad`, `eliminarPublicacionComunidad`, `editarPublicacionComunidad`, `votarEncuestaComunidad`, `comentarPublicacionComunidad` have `throw new DomainError` in the repo.
// We should probably remove the `throw`s from them if we can, but the user says:
// "Mueve permisos, baneo y protección del creador a ComunidadUseCases o al dominio, y deja el repositorio solo para persistir."
// The ones having "Estás baneado", "No tienes permisos" were unirse, expulsarMiembro, cambiarRol. Let's see if we missed others.
console.log('Removed old methods');
