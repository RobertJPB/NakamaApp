import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  ListarNotificaciones,
  MarcarTodasLeidas,
  MarcarLeida,
} from '../application/usecases/notificacion/NotificacionUseCases'
import type { INotificacionRepository } from '../domain/repositories/INotificacionRepository'
import type { IUsuarioBloqueosRepository } from '../domain/repositories/IUsuarioRepository'

const mockNotifRepo: INotificacionRepository = {
  listar: vi.fn(),
  marcarTodasLeidas: vi.fn(),
  marcarLeida: vi.fn(),
  create: vi.fn(),
}

const mockBloqueosRepo: IUsuarioBloqueosRepository = {
  bloquearUsuario: vi.fn(),
  desbloquearUsuario: vi.fn(),
  getBloqueados: vi.fn(),
  listarBloqueados: vi.fn(),
}

beforeEach(() => vi.clearAllMocks())

describe('ListarNotificaciones', () => {
  it('usa blockedIds externos si se pasan directamente', async () => {
    vi.mocked(mockNotifRepo.listar).mockResolvedValue([] as never)
    await new ListarNotificaciones(mockNotifRepo, mockBloqueosRepo).execute('user-1', ['blocked-1'])
    expect(mockBloqueosRepo.getBloqueados).not.toHaveBeenCalled()
    expect(mockNotifRepo.listar).toHaveBeenCalledWith('user-1', ['blocked-1'])
  })

  it('obtiene blockedIds del repo si no se pasan', async () => {
    vi.mocked(mockBloqueosRepo.getBloqueados).mockResolvedValue(['b-1', 'b-2'] as never)
    vi.mocked(mockNotifRepo.listar).mockResolvedValue([] as never)

    await new ListarNotificaciones(mockNotifRepo, mockBloqueosRepo).execute('user-1')

    expect(mockBloqueosRepo.getBloqueados).toHaveBeenCalledWith('user-1')
    expect(mockNotifRepo.listar).toHaveBeenCalledWith('user-1', ['b-1', 'b-2'])
  })

  it('funciona sin repo de bloqueos (no falla)', async () => {
    vi.mocked(mockNotifRepo.listar).mockResolvedValue([] as never)
    await new ListarNotificaciones(mockNotifRepo).execute('user-1')
    expect(mockNotifRepo.listar).toHaveBeenCalledWith('user-1', undefined)
  })
})

describe('MarcarTodasLeidas', () => {
  it('llama a marcarTodasLeidas con el userId', async () => {
    vi.mocked(mockNotifRepo.marcarTodasLeidas).mockResolvedValue(undefined as never)
    await new MarcarTodasLeidas(mockNotifRepo).execute('user-1')
    expect(mockNotifRepo.marcarTodasLeidas).toHaveBeenCalledWith('user-1')
  })
})

describe('MarcarLeida', () => {
  it('llama a marcarLeida con id y userId', async () => {
    vi.mocked(mockNotifRepo.marcarLeida).mockResolvedValue(undefined as never)
    await new MarcarLeida(mockNotifRepo).execute('notif-1', 'user-1')
    expect(mockNotifRepo.marcarLeida).toHaveBeenCalledWith('notif-1', 'user-1')
  })
})
