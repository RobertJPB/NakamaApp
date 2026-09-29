import { describe, it, expect, vi } from 'vitest'
import { CrearReporte } from '../application/usecases/reporte/CrearReporte'
import { IReporteRepository } from '../domain/repositories/IReporteRepository'

const REPORTE_MOCK = {
  id: 'rep1',
  reportadorId: 'u1',
  tipoContenido: 'RESENA',
  contenidoId: 'r1',
  motivo: 'Contenido ofensivo',
  estado: 'PENDIENTE',
  creadoEn: new Date(),
  actualizadoEn: new Date(),
}

const makeRepo = (overrides: Partial<IReporteRepository> = {}): IReporteRepository => ({
  create: vi.fn().mockResolvedValue(REPORTE_MOCK),
  findById: vi.fn().mockResolvedValue(null),
  findAll: vi.fn().mockResolvedValue([]),
  update: vi.fn().mockResolvedValue(REPORTE_MOCK),
  ...overrides,
})

describe('CrearReporte', () => {
  it('lanza 400 si el motivo está vacío', async () => {
    const repo = makeRepo()
    const uc = new CrearReporte(repo)
    await expect(
      uc.execute({ reportadorId: 'u1', tipoContenido: 'RESENA', motivo: '' })
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('lanza 400 si el tipoContenido está vacío', async () => {
    const repo = makeRepo()
    const uc = new CrearReporte(repo)
    await expect(
      uc.execute({ reportadorId: 'u1', tipoContenido: '', motivo: 'Spam' })
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('delega a reporteRepo.create cuando los datos son válidos', async () => {
    const create = vi.fn().mockResolvedValue(REPORTE_MOCK)
    const repo = makeRepo({ create })
    const uc = new CrearReporte(repo)

    const result = await uc.execute({
      reportadorId: 'u1',
      tipoContenido: 'RESENA',
      contenidoId: 'r1',
      motivo: 'Contenido ofensivo',
    })

    expect(create).toHaveBeenCalledOnce()
    expect(result).toMatchObject({ id: 'rep1' })
  })

  it('permite reportes sin contenidoId (reporte de usuario)', async () => {
    const create = vi.fn().mockResolvedValue({ ...REPORTE_MOCK, contenidoId: undefined })
    const repo = makeRepo({ create })
    const uc = new CrearReporte(repo)

    await uc.execute({
      reportadorId: 'u1',
      reportadoId: 'u2',
      tipoContenido: 'USUARIO',
      motivo: 'Acoso',
    })

    expect(create).toHaveBeenCalledOnce()
    const llamada = create.mock.calls[0][0]
    expect(llamada.reportadoId).toBe('u2')
    expect(llamada.tipoContenido).toBe('USUARIO')
  })
})
