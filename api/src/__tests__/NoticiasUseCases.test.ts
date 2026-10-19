import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  ObtenerNoticiasRecientes,
  ObtenerNoticiasPopulares,
} from '../application/usecases/noticias/NoticiasUseCases'
import { createMock } from './testHelpers'
import type { INoticiaRepository } from '../domain/repositories/INoticiaRepository'

describe('NoticiasUseCases', () => {
  let mockNoticiaRepo: {
    getRecientes: ReturnType<typeof vi.fn>
    getPopulares: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    mockNoticiaRepo = {
      getRecientes: vi.fn(),
      getPopulares: vi.fn(),
    }
  })

  it('ObtenerNoticiasRecientes llama al repositorio con el límite dado o por defecto', async () => {
    mockNoticiaRepo.getRecientes.mockResolvedValueOnce([{ id: 'n1', titulo: 'Noticia 1' }])
    const useCase = new ObtenerNoticiasRecientes(createMock<INoticiaRepository>(mockNoticiaRepo))

    const result = await useCase.execute(5)
    expect(result).toHaveLength(1)
    expect(mockNoticiaRepo.getRecientes).toHaveBeenCalledWith(5)
  })

  it('ObtenerNoticiasPopulares devuelve noticias del repo si existen', async () => {
    mockNoticiaRepo.getPopulares.mockResolvedValueOnce([{ id: 'pop-custom', titulo: 'Custom' }])
    const useCase = new ObtenerNoticiasPopulares(createMock<INoticiaRepository>(mockNoticiaRepo))

    const result = await useCase.execute()
    expect(result).toHaveLength(1)
    expect(result[0].titulo).toBe('Custom')
  })

  it('ObtenerNoticiasPopulares devuelve fallback por defecto si el repo está vacío', async () => {
    mockNoticiaRepo.getPopulares.mockResolvedValueOnce([])
    const useCase = new ObtenerNoticiasPopulares(createMock<INoticiaRepository>(mockNoticiaRepo))

    const result = await useCase.execute()
    expect(result.length).toBeGreaterThanOrEqual(3)
    expect(result[0].id).toBe('pop-1')
  })
})
