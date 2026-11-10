import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  ObtenerListaBiblioteca,
  ObtenerColumnasBiblioteca,
  GuardarColumnaBiblioteca,
  QuitarColumnaGuardada,
  GenerarInviteColumna,
  AceptarInviteColumna,
  CrearColumnaBiblioteca,
  ActualizarColumnaBiblioteca,
  EliminarColumnaBiblioteca,
  VerificarColaborador,
  ToggleFavoritoBiblioteca,
  ListarListasComunidad,
  ObtenerListaPublica,
} from '../application/usecases/biblioteca/BibliotecaUseCases'
import type { IBibliotecaRepository } from '../domain/repositories/IBibliotecaRepository'

const mockRepo: IBibliotecaRepository = {
  obtenerLista: vi.fn(),
  obtenerColumnas: vi.fn(),
  guardarColumna: vi.fn(),
  quitarColumnaGuardada: vi.fn(),
  generarInvite: vi.fn(),
  aceptarInvite: vi.fn(),
  crearColumna: vi.fn(),
  actualizarColumna: vi.fn(),
  eliminarColumna: vi.fn(),
  verificarColaborador: vi.fn(),
  toggleFavorito: vi.fn(),
  listarListasComunidad: vi.fn(),
  obtenerListaPublica: vi.fn(),
}

beforeEach(() => vi.clearAllMocks())

describe('ObtenerListaBiblioteca', () => {
  it('delega al repositorio y retorna la lista', async () => {
    const expected = [{ id: 'a1' }]
    vi.mocked(mockRepo.obtenerLista).mockResolvedValue(expected as never)
    const result = await new ObtenerListaBiblioteca(mockRepo).execute('user-1')
    expect(mockRepo.obtenerLista).toHaveBeenCalledWith('user-1')
    expect(result).toEqual(expected)
  })
})

describe('ObtenerColumnasBiblioteca', () => {
  it('retorna columnas del usuario', async () => {
    vi.mocked(mockRepo.obtenerColumnas).mockResolvedValue([] as never)
    await new ObtenerColumnasBiblioteca(mockRepo).execute('user-2')
    expect(mockRepo.obtenerColumnas).toHaveBeenCalledWith('user-2')
  })
})

describe('GuardarColumnaBiblioteca', () => {
  it('llama a guardarColumna con ids correctos', async () => {
    vi.mocked(mockRepo.guardarColumna).mockResolvedValue(undefined as never)
    await new GuardarColumnaBiblioteca(mockRepo).execute('col-1', 'user-1')
    expect(mockRepo.guardarColumna).toHaveBeenCalledWith('col-1', 'user-1')
  })
})

describe('QuitarColumnaGuardada', () => {
  it('llama a quitarColumnaGuardada', async () => {
    vi.mocked(mockRepo.quitarColumnaGuardada).mockResolvedValue(undefined as never)
    await new QuitarColumnaGuardada(mockRepo).execute('col-1', 'user-1')
    expect(mockRepo.quitarColumnaGuardada).toHaveBeenCalledWith('col-1', 'user-1')
  })
})

describe('GenerarInviteColumna', () => {
  it('retorna el token de invite', async () => {
    vi.mocked(mockRepo.generarInvite).mockResolvedValue({ token: 'abc123' } as never)
    const result = await new GenerarInviteColumna(mockRepo).execute('col-1', 'user-1')
    expect(result).toEqual({ token: 'abc123' })
  })
})

describe('AceptarInviteColumna', () => {
  it('llama a aceptarInvite', async () => {
    vi.mocked(mockRepo.aceptarInvite).mockResolvedValue(undefined as never)
    await new AceptarInviteColumna(mockRepo).execute('col-1', 'user-1')
    expect(mockRepo.aceptarInvite).toHaveBeenCalledWith('col-1', 'user-1')
  })
})

describe('CrearColumnaBiblioteca', () => {
  it('crea columna con dto correcto', async () => {
    const dto = { nombre: 'Mi Columna', descripcion: 'desc' }
    vi.mocked(mockRepo.crearColumna).mockResolvedValue({ id: 'col-new' } as never)
    const result = await new CrearColumnaBiblioteca(mockRepo).execute('user-1', dto)
    expect(mockRepo.crearColumna).toHaveBeenCalledWith('user-1', dto)
    expect(result).toEqual({ id: 'col-new' })
  })
})

describe('ActualizarColumnaBiblioteca', () => {
  it('actualiza columna con los datos parciales', async () => {
    vi.mocked(mockRepo.actualizarColumna).mockResolvedValue({ id: 'col-1' } as never)
    await new ActualizarColumnaBiblioteca(mockRepo).execute('col-1', 'user-1', { nombre: 'Nuevo' })
    expect(mockRepo.actualizarColumna).toHaveBeenCalledWith('col-1', 'user-1', { nombre: 'Nuevo' })
  })
})

describe('EliminarColumnaBiblioteca', () => {
  it('llama a eliminarColumna', async () => {
    vi.mocked(mockRepo.eliminarColumna).mockResolvedValue(undefined as never)
    await new EliminarColumnaBiblioteca(mockRepo).execute('col-1', 'user-1')
    expect(mockRepo.eliminarColumna).toHaveBeenCalledWith('col-1', 'user-1')
  })
})

describe('VerificarColaborador', () => {
  it('llama a verificarColaborador con parámetros correctos', async () => {
    vi.mocked(mockRepo.verificarColaborador).mockResolvedValue(undefined as never)
    await new VerificarColaborador(mockRepo).execute('user-1', 'owner-1', 'ACTIVO')
    expect(mockRepo.verificarColaborador).toHaveBeenCalledWith('user-1', 'owner-1', 'ACTIVO')
  })
})

describe('ToggleFavoritoBiblioteca', () => {
  it('retorna el resultado del repositorio', async () => {
    vi.mocked(mockRepo.toggleFavorito).mockResolvedValue({ favorito: true } as never)
    const result = await new ToggleFavoritoBiblioteca(mockRepo).execute('anime-1', 'user-1')
    expect(result).toEqual({ favorito: true })
  })
})

describe('ListarListasComunidad', () => {
  it('limita la cantidad pedida entre 1 y 48', async () => {
    vi.mocked(mockRepo.listarListasComunidad).mockResolvedValue([])
    const uc = new ListarListasComunidad(mockRepo)
    await uc.execute('viewer', 500)
    await uc.execute(undefined, 0)
    await uc.execute(undefined)
    expect(mockRepo.listarListasComunidad).toHaveBeenNthCalledWith(1, 'viewer', 48)
    expect(mockRepo.listarListasComunidad).toHaveBeenNthCalledWith(2, undefined, 1)
    expect(mockRepo.listarListasComunidad).toHaveBeenNthCalledWith(3, undefined, 24)
  })
})

describe('ObtenerListaPublica', () => {
  it('delega en el repositorio con el usuario que la mira', async () => {
    const detalle = { id: 'c1', animes: [] }
    vi.mocked(mockRepo.obtenerListaPublica).mockResolvedValue(detalle as never)
    await expect(new ObtenerListaPublica(mockRepo).execute('c1', 'u1')).resolves.toBe(detalle)
    expect(mockRepo.obtenerListaPublica).toHaveBeenCalledWith('c1', 'u1')
  })
})
