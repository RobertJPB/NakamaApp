import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  ObtenerListaManga,
  ObtenerStatsManga,
  AgregarMangaALista,
  ActualizarMangaEnLista,
  EliminarMangaDeLista,
  ToggleFavoritoManga,
} from '../application/usecases/biblioteca/BibliotecaMangaUseCases'
import type { IListaMangaRepository } from '../domain/repositories/IListaMangaRepository'

const mockRepo: IListaMangaRepository = {
  findByUsuario: vi.fn(),
  getStats: vi.fn(),
  upsert: vi.fn(),
  findEntrada: vi.fn(),
  delete: vi.fn(),
}

beforeEach(() => vi.clearAllMocks())

describe('ObtenerListaManga', () => {
  it('retorna la lista del usuario', async () => {
    const expected = [{ mangaId: 'm1' }]
    vi.mocked(mockRepo.findByUsuario).mockResolvedValue(expected as never)
    const result = await new ObtenerListaManga(mockRepo).execute('user-1')
    expect(result).toEqual(expected)
  })
})

describe('ObtenerStatsManga', () => {
  it('retorna estadísticas del usuario', async () => {
    const stats = { total: 5, leyendo: 2 }
    vi.mocked(mockRepo.getStats).mockResolvedValue(stats as never)
    const result = await new ObtenerStatsManga(mockRepo).execute('user-1')
    expect(result).toEqual(stats)
  })
})

describe('AgregarMangaALista', () => {
  it('llama a upsert con el estado envuelto en array', async () => {
    vi.mocked(mockRepo.upsert).mockResolvedValue({ mangaId: 'm1' } as never)
    await new AgregarMangaALista(mockRepo).execute({
      usuarioId: 'user-1',
      mangaId: 'm1',
      estado: 'LEYENDO',
    })
    expect(mockRepo.upsert).toHaveBeenCalledWith({
      usuarioId: 'user-1',
      mangaId: 'm1',
      estados: ['LEYENDO'],
    })
  })
})

describe('ActualizarMangaEnLista', () => {
  it('lanza 404 si la entrada no existe', async () => {
    vi.mocked(mockRepo.findEntrada).mockResolvedValue(null as never)
    await expect(
      new ActualizarMangaEnLista(mockRepo).execute({
        usuarioId: 'user-1',
        mangaId: 'm1',
      })
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('hace upsert con los valores actuales cuando no se pasan opcionales', async () => {
    const entrada = {
      mangaId: 'm1',
      estados: ['COMPLETADO'],
      capitulosLeidos: 10,
      esPrivada: false,
      notasPrivadas: '',
    }
    vi.mocked(mockRepo.findEntrada).mockResolvedValue(entrada as never)
    vi.mocked(mockRepo.upsert).mockResolvedValue(entrada as never)

    await new ActualizarMangaEnLista(mockRepo).execute({ usuarioId: 'user-1', mangaId: 'm1' })

    expect(mockRepo.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ estados: ['COMPLETADO'], capitulosLeidos: 10 })
    )
  })
})

describe('EliminarMangaDeLista', () => {
  it('llama a delete con los ids correctos', async () => {
    vi.mocked(mockRepo.delete).mockResolvedValue(undefined as never)
    await new EliminarMangaDeLista(mockRepo).execute('user-1', 'm1')
    expect(mockRepo.delete).toHaveBeenCalledWith('user-1', 'm1')
  })
})

describe('ToggleFavoritoManga', () => {
  it('invierte esFavorito cuando ya existe entrada', async () => {
    vi.mocked(mockRepo.findEntrada).mockResolvedValue({ esFavorito: false } as never)
    vi.mocked(mockRepo.upsert).mockResolvedValue(undefined as never)

    const result = await new ToggleFavoritoManga(mockRepo).execute('user-1', 'm1')
    expect(result).toEqual({ esFavorito: true })
    expect(mockRepo.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ esFavorito: true })
    )
  })

  it('establece esFavorito en true cuando no hay entrada previa', async () => {
    vi.mocked(mockRepo.findEntrada).mockResolvedValue(null as never)
    vi.mocked(mockRepo.upsert).mockResolvedValue(undefined as never)

    const result = await new ToggleFavoritoManga(mockRepo).execute('user-1', 'm2')
    expect(result).toEqual({ esFavorito: true })
  })
})
