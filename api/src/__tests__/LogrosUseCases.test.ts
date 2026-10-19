import { describe, it, expect, vi, beforeEach } from 'vitest'
import { LogrosUseCases } from '../application/usecases/logros/LogrosUseCases'

import { ILogroRepository } from '../domain/repositories/ILogroRepository'
import { createMock } from './testHelpers'

describe('LogrosUseCases', () => {
  let mockLogroRepo: {
    obtenerLogrosUsuario: ReturnType<typeof vi.fn>
    obtenerTodosLosLogros: ReturnType<typeof vi.fn>
    obtenerLogroPorCondicion: ReturnType<typeof vi.fn>
    obtenerLogrosAsignados: ReturnType<typeof vi.fn>
    obtenerMetricasUsuario: ReturnType<typeof vi.fn>
    otorgarLogro: ReturnType<typeof vi.fn>
  }
  let useCase: LogrosUseCases

  beforeEach(() => {
    mockLogroRepo = {
      obtenerLogrosUsuario: vi.fn(),
      obtenerTodosLosLogros: vi.fn(),
      obtenerLogroPorCondicion: vi.fn(),
      obtenerLogrosAsignados: vi.fn(),
      obtenerMetricasUsuario: vi.fn(),
      otorgarLogro: vi.fn(),
    }
    useCase = new LogrosUseCases(createMock<ILogroRepository>(mockLogroRepo))
  })

  it('obtiene logros de un usuario', async () => {
    mockLogroRepo.obtenerLogrosUsuario.mockResolvedValueOnce([{ id: 'l1', nombre: 'Primer Like' }])
    const res = await useCase.obtenerLogrosUsuario('u1')
    expect(res).toHaveLength(1)
    expect(mockLogroRepo.obtenerLogrosUsuario).toHaveBeenCalledWith('u1')
  })

  it('obtiene todos los logros', async () => {
    mockLogroRepo.obtenerTodosLosLogros.mockResolvedValueOnce([{ id: 'l1' }, { id: 'l2' }])
    const res = await useCase.obtenerTodosLosLogros()
    expect(res).toHaveLength(2)
  })

  it('devuelve null si la condición de logro no existe en el catálogo', async () => {
    mockLogroRepo.obtenerLogroPorCondicion.mockResolvedValueOnce(null)
    const res = await useCase.verificarYOtorgarLogro('u1', 'CONDICION_INEXISTENTE')
    expect(res).toBeNull()
  })

  it('otorga el logro si el usuario cumple la condición y no lo tenía', async () => {
    const logro = { id: 'l1', nombre: 'Crítico Novato', condicion: 'PRIMERA_RESENA' }
    mockLogroRepo.obtenerLogroPorCondicion.mockResolvedValueOnce(logro)
    mockLogroRepo.obtenerLogrosAsignados.mockResolvedValueOnce([])
    mockLogroRepo.obtenerMetricasUsuario.mockReturnValueOnce({
      totalResenas: vi.fn().mockResolvedValue(1),
      totalComentarios: vi.fn().mockResolvedValue(0),
      totalLikesRecibidos: vi.fn().mockResolvedValue(0),
      totalSeguidores: vi.fn().mockResolvedValue(0),
      totalAnimes: vi.fn().mockResolvedValue(1),
    })

    const res = await useCase.verificarYOtorgarLogro('u1', 'PRIMERA_RESENA')
    expect(res).toEqual(logro)
    expect(mockLogroRepo.otorgarLogro).toHaveBeenCalledWith('u1', 'l1')
  })

  it('no otorga el logro si el usuario ya lo tiene desbloqueado', async () => {
    const logro = { id: 'l1', nombre: 'Crítico Novato', condicion: 'PRIMERA_RESENA' }
    mockLogroRepo.obtenerLogroPorCondicion.mockResolvedValueOnce(logro)
    mockLogroRepo.obtenerLogrosAsignados.mockResolvedValueOnce([
      { id: 'lu-1', logroId: 'l1', usuarioId: 'u1', desbloqueadoEn: new Date() },
    ])
    mockLogroRepo.obtenerMetricasUsuario.mockReturnValueOnce({
      totalResenas: vi.fn().mockResolvedValue(5),
    })

    const res = await useCase.verificarYOtorgarLogro('u1', 'PRIMERA_RESENA')
    expect(res).toBeNull()
    expect(mockLogroRepo.otorgarLogro).not.toHaveBeenCalled()
  })
})
