import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  CrearPublicacionFeed,
  EliminarPublicacionFeed,
  ToggleLikePublicacion,
  ObtenerComentarios,
  CrearComentario,
  EliminarComentario,
} from '../application/usecases/feed/FeedUseCases'
import { DomainError } from '../domain/errors/DomainError'

describe('FeedUseCases', () => {
  let feedRepoMock: {
    crearPublicacion: ReturnType<typeof vi.fn>
    eliminarPublicacion: ReturnType<typeof vi.fn>
    eliminarFeedResena: ReturnType<typeof vi.fn>
    toggleLike: ReturnType<typeof vi.fn>
    obtenerComentarios: ReturnType<typeof vi.fn>
    crearComentario: ReturnType<typeof vi.fn>
    eliminarComentario: ReturnType<typeof vi.fn>
    obtenerComentariosPaginados: ReturnType<typeof vi.fn>
  }
  let feedCacheMock: {
    invalidate: ReturnType<typeof vi.fn>
  }
  let eventBusMock: {
    publish: ReturnType<typeof vi.fn>
  }
  let usuarioRepoMock: {
    getBloqueados: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    vi.clearAllMocks()
    feedRepoMock = {
      crearPublicacion: vi.fn(),
      eliminarPublicacion: vi.fn(),
      eliminarFeedResena: vi.fn(),
      toggleLike: vi.fn(),
      obtenerComentarios: vi.fn(),
      crearComentario: vi.fn(),
      eliminarComentario: vi.fn(),
      obtenerComentariosPaginados: vi.fn(),
    }
    feedCacheMock = {
      invalidate: vi.fn(),
    }
    eventBusMock = {
      publish: vi.fn(),
    }
    usuarioRepoMock = {
      getBloqueados: vi.fn(),
    }
  })

  describe('CrearPublicacionFeed', () => {
    it('rechaza una encuesta con menos de 2 opciones', async () => {
      const useCase = new CrearPublicacionFeed(feedRepoMock as never, feedCacheMock as never)
      await expect(
        useCase.execute({
          usuarioId: 'u1',
          tipo: 'encuesta',
          opciones: ['Solo una'],
        })
      ).rejects.toThrow(DomainError)
    })

    it('crea publicacion e invalida la cache del usuario', async () => {
      const useCase = new CrearPublicacionFeed(feedRepoMock as never, feedCacheMock as never)
      const mockPub = { id: 'p1', usuarioId: 'u1', contenido: 'Hola mundo' }
      feedRepoMock.crearPublicacion.mockResolvedValueOnce(mockPub)

      const result = await useCase.execute({
        usuarioId: 'u1',
        contenido: 'Hola mundo',
      })

      expect(feedRepoMock.crearPublicacion).toHaveBeenCalled()
      expect(feedCacheMock.invalidate).toHaveBeenCalledWith('u1')
      expect(result).toEqual(mockPub)
    })
  })

  describe('EliminarPublicacionFeed', () => {
    it('llama a eliminarPublicacion en el repositorio', async () => {
      const useCase = new EliminarPublicacionFeed(feedRepoMock as never)
      await useCase.execute('p1', 'u1')
      expect(feedRepoMock.eliminarPublicacion).toHaveBeenCalledWith('p1', 'u1')
    })
  })

  describe('ToggleLikePublicacion', () => {
    it('emite evento publicacion.likeada si la accion fue liked y el autor no es el mismo', async () => {
      const useCase = new ToggleLikePublicacion(feedRepoMock as never, eventBusMock as never)
      feedRepoMock.toggleLike.mockResolvedValueOnce({
        accion: 'liked',
        autorId: 'autor-99',
      })

      const res = await useCase.execute('p1', 'u1')

      expect(res).toEqual({ accion: 'liked' })
      expect(eventBusMock.publish).toHaveBeenCalledWith(
        expect.objectContaining({
          eventName: 'publicacion.likeada',
          publicacionId: 'p1',
          autorId: 'autor-99',
          usuarioId: 'u1',
        })
      )
    })

    it('no emite evento si el autor da like a su propia publicacion', async () => {
      const useCase = new ToggleLikePublicacion(feedRepoMock as never, eventBusMock as never)
      feedRepoMock.toggleLike.mockResolvedValueOnce({
        accion: 'liked',
        autorId: 'u1',
      })

      const res = await useCase.execute('p1', 'u1')

      expect(res).toEqual({ accion: 'liked' })
      expect(eventBusMock.publish).not.toHaveBeenCalled()
    })
  })

  describe('CrearComentario', () => {
    it('crea comentario y publica evento comentario.creado para el autor', async () => {
      const useCase = new CrearComentario(feedRepoMock as never, eventBusMock as never)
      feedRepoMock.crearComentario.mockResolvedValueOnce({
        id: 'c1',
        autorObjetivoId: 'autor-123',
        contenido: 'Gran post',
      })

      const res = await useCase.execute({
        tipo: 'publicacion',
        id: 'p1',
        usuarioId: 'u2',
        contenido: 'Gran post',
      })

      expect(eventBusMock.publish).toHaveBeenCalledWith(
        expect.objectContaining({
          eventName: 'comentario.creado',
          autorId: 'autor-123',
          usuarioId: 'u2',
        })
      )
      expect(res).toEqual({ id: 'c1', contenido: 'Gran post' })
    })
  })

  describe('EliminarComentario', () => {
    it('elimina comentario en repositorio', async () => {
      const useCase = new EliminarComentario(feedRepoMock as never)
      await useCase.execute('publicacion', 'p1', 'c1', 'u1')
      expect(feedRepoMock.eliminarComentario).toHaveBeenCalledWith('publicacion', 'p1', 'c1', 'u1')
    })
  })

  describe('ObtenerComentarios', () => {
    it('obtiene comentarios filtrando usuarios bloqueados', async () => {
      const useCase = new ObtenerComentarios(feedRepoMock as never, usuarioRepoMock as never)
      usuarioRepoMock.getBloqueados.mockResolvedValueOnce(['bloqueado-1'])
      feedRepoMock.obtenerComentarios.mockResolvedValueOnce([{ id: 'c1' }])

      const res = await useCase.execute('publicacion', 'p1', 'u1')

      expect(usuarioRepoMock.getBloqueados).toHaveBeenCalledWith('u1')
      expect(feedRepoMock.obtenerComentarios).toHaveBeenCalledWith('publicacion', 'p1', [
        'bloqueado-1',
      ])
      expect(res).toHaveLength(1)
    })
  })
})
