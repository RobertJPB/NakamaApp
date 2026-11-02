import { describe, it, expect, vi, beforeEach } from 'vitest'
import { EvaluadorLogrosService } from '../../application/services/EvaluadorLogrosService'
import { LogrosUseCases } from '../../application/usecases/logros/LogrosUseCases'
import { LogroDefinicionProps } from '../../domain/entities/UsuarioLogros'
import { LogroDTO } from '../../domain/repositories/ILogroRepository'

describe('EvaluadorLogrosService', () => {
  let service: EvaluadorLogrosService
  let mockLogrosUseCases: Partial<LogrosUseCases>
  let mockNotificationEmitter: ReturnType<typeof vi.fn>
  const mockLogger = {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockLogrosUseCases = {
      obtenerTodosLosLogros: vi.fn(),
      obtenerLogrosUsuario: vi.fn(),
      verificarYOtorgarLogro: vi.fn(),
    }
    mockNotificationEmitter = vi.fn()
    service = new EvaluadorLogrosService(
      mockLogrosUseCases as LogrosUseCases,
      mockNotificationEmitter,
      mockLogger
    )
  })

  it('evalúa logros y emite evento cuando el usuario desbloquea un nuevo logro', async () => {
    const todosLosLogros: LogroDefinicionProps[] = [
      {
        id: 'logro-1',
        nombre: 'Primer Anime',
        condicion: 'ANIMES_1',
        descripcion: 'Vio 1 anime',
        imagenUrl: '/img1.png',
      },
      {
        id: 'logro-2',
        nombre: 'Crítico',
        condicion: 'RESENAS_5',
        descripcion: 'Escribió 5 reseñas',
        imagenUrl: '/img2.png',
      },
    ]
    const logrosUsuario: Pick<LogroDTO, 'id' | 'desbloqueado'>[] = [
      { id: 'logro-1', desbloqueado: true },
    ]

    vi.mocked(mockLogrosUseCases.obtenerTodosLosLogros!).mockResolvedValueOnce(todosLosLogros)
    vi.mocked(mockLogrosUseCases.obtenerLogrosUsuario!).mockResolvedValueOnce(
      logrosUsuario as LogroDTO[]
    )
    vi.mocked(mockLogrosUseCases.verificarYOtorgarLogro!).mockResolvedValueOnce({
      id: 'logro-2',
      nombre: 'Crítico',
      condicion: 'RESENAS_5',
      descripcion: 'Escribió 5 reseñas',
      imagenUrl: '/img2.png',
    })

    await service.evaluarLogros('user-100')

    expect(mockLogrosUseCases.verificarYOtorgarLogro).toHaveBeenCalledWith('user-100', 'RESENAS_5')
    expect(mockNotificationEmitter).toHaveBeenCalledWith('user-100', 'nuevo_logro', {
      logroId: 'logro-2',
      nombre: 'Crítico',
      descripcion: 'Escribió 5 reseñas',
      imagenUrl: '/img2.png',
    })
  })

  it('no re-evalúa logros que el usuario ya tiene desbloqueados', async () => {
    const todosLosLogros: LogroDefinicionProps[] = [
      { id: 'logro-1', nombre: 'Primer Anime', condicion: 'ANIMES_1' },
    ]
    const logrosUsuario: Pick<LogroDTO, 'id' | 'desbloqueado'>[] = [
      { id: 'logro-1', desbloqueado: true },
    ]

    vi.mocked(mockLogrosUseCases.obtenerTodosLosLogros!).mockResolvedValueOnce(todosLosLogros)
    vi.mocked(mockLogrosUseCases.obtenerLogrosUsuario!).mockResolvedValueOnce(
      logrosUsuario as LogroDTO[]
    )

    await service.evaluarLogros('user-100')

    expect(mockLogrosUseCases.verificarYOtorgarLogro).not.toHaveBeenCalled()
    expect(mockNotificationEmitter).not.toHaveBeenCalled()
  })

  it('soporta emisor socket con interfaz .to(room).emit(ev, data)', async () => {
    const mockSocketEmit = vi.fn()
    const mockTo = vi.fn().mockReturnValue({ emit: mockSocketEmit })
    const socketEmitter = () => ({ to: mockTo })

    const socketService = new EvaluadorLogrosService(
      mockLogrosUseCases as LogrosUseCases,
      socketEmitter,
      mockLogger
    )

    vi.mocked(mockLogrosUseCases.obtenerTodosLosLogros!).mockResolvedValueOnce([
      {
        id: 'logro-new',
        condicion: 'COND_NEW',
        nombre: 'Nuevo',
        descripcion: 'Desc',
        imagenUrl: '/icon.png',
      },
    ] satisfies LogroDefinicionProps[])
    vi.mocked(mockLogrosUseCases.obtenerLogrosUsuario!).mockResolvedValueOnce([])
    vi.mocked(mockLogrosUseCases.verificarYOtorgarLogro!).mockResolvedValueOnce({
      id: 'logro-new',
      nombre: 'Nuevo',
      condicion: 'COND_NEW',
      descripcion: 'Desc',
      imagenUrl: '/icon.png',
    })

    await socketService.evaluarLogros('user-socket-1')

    expect(mockTo).toHaveBeenCalledWith('user_user-socket-1')
    expect(mockSocketEmit).toHaveBeenCalledWith('nuevo_logro', {
      logroId: 'logro-new',
      nombre: 'Nuevo',
      descripcion: 'Desc',
      imagenUrl: '/icon.png',
    })
  })

  it('captura errores y los loguea adecuadamente sin lanzar', async () => {
    vi.mocked(mockLogrosUseCases.obtenerTodosLosLogros!).mockRejectedValueOnce(
      new Error('DB failure')
    )

    await expect(service.evaluarLogros('user-fail')).resolves.not.toThrow()
    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.objectContaining({ err: expect.any(Error) }),
      expect.stringContaining(
        '[EvaluadorLogros] Error al evaluar logros para el usuario user-fail:'
      )
    )
  })

  it('advierte con logger.warn si LogrosUseCases no está provisto', async () => {
    const uninitializedService = new EvaluadorLogrosService(
      null as unknown as LogrosUseCases,
      undefined,
      mockLogger
    )

    await uninitializedService.evaluarLogros('user-no-uc')
    expect(mockLogger.warn).toHaveBeenCalledWith(
      expect.stringContaining(
        '[EvaluadorLogros] LogrosUseCases no provisto para el usuario user-no-uc'
      )
    )
  })
})
