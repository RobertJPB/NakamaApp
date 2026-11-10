import { bibliotecaRepo, listaRepo, listaMangaRepo, animeRepo } from '../repositories'
import { animeCache } from '../services'
import { logrosUseCases, evaluadorLogros } from './logros'

import {
  ObtenerListaBiblioteca,
  ObtenerColumnasBiblioteca,
  GuardarColumnaBiblioteca,
  QuitarColumnaGuardada,
  GenerarInviteColumna,
  ListarListasComunidad,
  ObtenerListaPublica,
  AceptarInviteColumna,
  CrearColumnaBiblioteca,
  ActualizarColumnaBiblioteca,
  EliminarColumnaBiblioteca,
  ToggleFavoritoBiblioteca,
  VerificarColaborador,
} from '../../../application/usecases/biblioteca/BibliotecaUseCases'
import { AgregarALista } from '../../../application/usecases/biblioteca/AgregarALista'
import { EliminarDeLista } from '../../../application/usecases/biblioteca/EliminarDeLista'
import {
  ObtenerListaManga,
  ObtenerStatsManga,
  AgregarMangaALista,
  ActualizarMangaEnLista,
  EliminarMangaDeLista,
  ToggleFavoritoManga,
} from '../../../application/usecases/biblioteca/BibliotecaMangaUseCases'

export const obtenerListaBiblioteca = new ObtenerListaBiblioteca(bibliotecaRepo)
export const obtenerColumnasBiblioteca = new ObtenerColumnasBiblioteca(bibliotecaRepo)
export const guardarColumnaBiblioteca = new GuardarColumnaBiblioteca(bibliotecaRepo)
export const quitarColumnaGuardada = new QuitarColumnaGuardada(bibliotecaRepo)
export const generarInviteColumna = new GenerarInviteColumna(bibliotecaRepo)
export const listarListasComunidad = new ListarListasComunidad(bibliotecaRepo)
export const obtenerListaPublica = new ObtenerListaPublica(bibliotecaRepo)
export const aceptarInviteColumna = new AceptarInviteColumna(bibliotecaRepo)
export const crearColumnaBiblioteca = new CrearColumnaBiblioteca(bibliotecaRepo)
export const actualizarColumnaBiblioteca = new ActualizarColumnaBiblioteca(bibliotecaRepo)
export const eliminarColumnaBiblioteca = new EliminarColumnaBiblioteca(bibliotecaRepo)
export const toggleFavoritoBiblioteca = new ToggleFavoritoBiblioteca(bibliotecaRepo)
export const verificarColaborador = new VerificarColaborador(bibliotecaRepo)

export const agregarALista = new AgregarALista(
  listaRepo,
  logrosUseCases,
  animeRepo,
  animeCache,
  evaluadorLogros
)
export const eliminarDeLista = new EliminarDeLista(listaRepo)

export const obtenerListaManga = new ObtenerListaManga(listaMangaRepo)
export const obtenerStatsManga = new ObtenerStatsManga(listaMangaRepo)
export const agregarMangaALista = new AgregarMangaALista(listaMangaRepo)
export const actualizarMangaEnLista = new ActualizarMangaEnLista(listaMangaRepo)
export const eliminarMangaDeLista = new EliminarMangaDeLista(listaMangaRepo)
export const toggleFavoritoManga = new ToggleFavoritoManga(listaMangaRepo)

export const bibliotecaModule = {
  obtenerListaBiblioteca,
  obtenerColumnasBiblioteca,
  guardarColumnaBiblioteca,
  quitarColumnaGuardada,
  generarInviteColumna,
  listarListasComunidad,
  obtenerListaPublica,
  aceptarInviteColumna,
  crearColumnaBiblioteca,
  actualizarColumnaBiblioteca,
  eliminarColumnaBiblioteca,
  toggleFavoritoBiblioteca,
  verificarColaborador,
  agregarALista,
  eliminarDeLista,
  obtenerListaManga,
  obtenerStatsManga,
  agregarMangaALista,
  actualizarMangaEnLista,
  eliminarMangaDeLista,
  toggleFavoritoManga,
}
