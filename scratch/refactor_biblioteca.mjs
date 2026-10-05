import fs from 'fs'
import path from 'path'

const controllerPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/presentation/controllers/BibliotecaController.ts'
let content = fs.readFileSync(controllerPath, 'utf-8')

// Remove all BibliotecaUseCases imports
content = content.replace(/import \{.*\} from "\.\.\/\.\.\/application\/usecases\/biblioteca\/BibliotecaUseCases";\n/g, '')

// Add IBibliotecaRepository import
content = content.replace(/import \{ IAnimeRepository \} from "\.\.\/\.\.\/domain\/repositories\/IAnimeRepository";/, 'import { IAnimeRepository } from "../../domain/repositories/IAnimeRepository";\nimport { IBibliotecaRepository } from "../../domain/repositories/IBibliotecaRepository";')

// Refactor constructor
const oldConstructor = `  constructor(private obtenerListaBiblioteca: ObtenerListaBiblioteca, private obtenerColumnasBiblioteca: ObtenerColumnasBiblioteca, private guardarColumnaBiblioteca: GuardarColumnaBiblioteca, private quitarColumnaGuardadaUseCase: QuitarColumnaGuardada, private generarInviteColumna: GenerarInviteColumna, private aceptarInviteColumna: AceptarInviteColumna, private crearColumnaBiblioteca: CrearColumnaBiblioteca, private actualizarColumnaBiblioteca: ActualizarColumnaBiblioteca, private eliminarColumnaBiblioteca: EliminarColumnaBiblioteca, private verificarColaborador: VerificarColaborador, private obtenerDetalleAnime: ObtenerDetalleAnime, private agregarALista: AgregarALista, private animeDataService: IAnimeRepository, private animeCache: ICache<any>, private logrosUseCases: LogrosUseCases, private eliminarDeLista: EliminarDeLista, private toggleFavoritoBiblioteca: ToggleFavoritoBiblioteca) {}`

const newConstructor = `  constructor(
    private bibliotecaRepo: IBibliotecaRepository,
    private obtenerDetalleAnime: ObtenerDetalleAnime,
    private agregarALista: AgregarALista,
    private animeDataService: IAnimeRepository,
    private animeCache: ICache<any>,
    private logrosUseCases: LogrosUseCases,
    private eliminarDeLista: EliminarDeLista
  ) {}`
  
content = content.replace(oldConstructor, newConstructor)

// Replace this.usecase.execute with this.bibliotecaRepo.method
const replacements = [
  ['this.obtenerListaBiblioteca.execute', 'this.bibliotecaRepo.obtenerLista'],
  ['this.obtenerColumnasBiblioteca.execute', 'this.bibliotecaRepo.obtenerColumnas'],
  ['this.guardarColumnaBiblioteca.execute', 'this.bibliotecaRepo.guardarColumna'],
  ['this.quitarColumnaGuardadaUseCase.execute', 'this.bibliotecaRepo.quitarColumnaGuardada'],
  ['this.generarInviteColumna.execute', 'this.bibliotecaRepo.generarInvite'],
  ['this.aceptarInviteColumna.execute', 'this.bibliotecaRepo.aceptarInvite'],
  ['this.crearColumnaBiblioteca.execute', 'this.bibliotecaRepo.crearColumna'],
  ['this.actualizarColumnaBiblioteca.execute', 'this.bibliotecaRepo.actualizarColumna'],
  ['this.eliminarColumnaBiblioteca.execute', 'this.bibliotecaRepo.eliminarColumna'],
  ['this.verificarColaborador.execute', 'this.bibliotecaRepo.verificarColaborador'],
  ['this.toggleFavoritoBiblioteca.execute', 'this.bibliotecaRepo.toggleFavorito']
]

for (const [oldCall, newCall] of replacements) {
  content = content.replace(new RegExp(oldCall.replace(/\./g, '\\.'), 'g'), newCall)
}

fs.writeFileSync(controllerPath, content)

// Refactor container
const containerPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/container/index.ts'
let containerContent = fs.readFileSync(containerPath, 'utf-8')

// Export bibliotecaRepo
if (!containerContent.includes('export const bibliotecaRepo = repos.bibliotecaRepo')) {
  containerContent = containerContent.replace(/export const usuarioRepo = repos\.usuarioRepo/, 'export const usuarioRepo = repos.usuarioRepo\nexport const bibliotecaRepo = repos.bibliotecaRepo')
}

// Remove usecases instances and exports
const toRemove = [
  'export const obtenerListaBiblioteca = new ObtenerListaBiblioteca(repos.bibliotecaRepo)',
  'export const obtenerColumnasBiblioteca = new ObtenerColumnasBiblioteca(repos.bibliotecaRepo)',
  'export const guardarColumnaBiblioteca = new GuardarColumnaBiblioteca(repos.bibliotecaRepo)',
  'export const quitarColumnaGuardada = new QuitarColumnaGuardada(repos.bibliotecaRepo)',
  'export const generarInviteColumna = new GenerarInviteColumna(repos.bibliotecaRepo)',
  'export const aceptarInviteColumna = new AceptarInviteColumna(repos.bibliotecaRepo)',
  'export const crearColumnaBiblioteca = new CrearColumnaBiblioteca(repos.bibliotecaRepo)',
  'export const actualizarColumnaBiblioteca = new ActualizarColumnaBiblioteca(repos.bibliotecaRepo)',
  'export const eliminarColumnaBiblioteca = new EliminarColumnaBiblioteca(repos.bibliotecaRepo)',
  'export const verificarColaborador = new VerificarColaborador(repos.bibliotecaRepo)',
  'export const toggleFavoritoBiblioteca = new ToggleFavoritoBiblioteca(repos.bibliotecaRepo)'
]

for (const line of toRemove) {
  containerContent = containerContent.replace(new RegExp(line.replace(/\(/g, '\\(').replace(/\)/g, '\\)') + '\\n?', 'g'), '')
}

fs.writeFileSync(containerPath, containerContent)

// Refactor routes
const routesPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/presentation/routes/biblioteca.routes.ts'
let routesContent = fs.readFileSync(routesPath, 'utf-8')

const oldRouteCtrl = `const ctrl = new BibliotecaController(container.obtenerListaBiblioteca, container.obtenerColumnasBiblioteca, container.guardarColumnaBiblioteca, container.quitarColumnaGuardada, container.generarInviteColumna, container.aceptarInviteColumna, container.crearColumnaBiblioteca, container.actualizarColumnaBiblioteca, container.eliminarColumnaBiblioteca, container.verificarColaborador, container.obtenerDetalleAnime, container.agregarALista, container.animeDataService, container.animeCache, container.logrosUseCases, container.eliminarDeLista, container.toggleFavoritoBiblioteca)`
const newRouteCtrl = `const ctrl = new BibliotecaController(
  container.bibliotecaRepo,
  container.obtenerDetalleAnime,
  container.agregarALista,
  container.animeDataService,
  container.animeCache,
  container.logrosUseCases,
  container.eliminarDeLista
)`

routesContent = routesContent.replace(oldRouteCtrl, newRouteCtrl)
fs.writeFileSync(routesPath, routesContent)

console.log('Refactoring complete')
