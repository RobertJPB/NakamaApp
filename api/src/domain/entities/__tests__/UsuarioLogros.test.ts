import { describe, it, expect, vi } from 'vitest'
import { UsuarioLogros, IMetricasUsuario } from '../UsuarioLogros'

describe('UsuarioLogros', () => {
  const metricasMock: IMetricasUsuario = {
    totalAnimes: vi.fn().mockResolvedValue(0),
    totalCompletados: vi.fn().mockResolvedValue(0),
    totalAbandonados: vi.fn().mockResolvedValue(0),
    totalViendo: vi.fn().mockResolvedValue(0),
    totalPeliculas: vi.fn().mockResolvedValue(0),
    totalMangas: vi.fn().mockResolvedValue(0),
    totalResenas: vi.fn().mockResolvedValue(0),
    totalResenasBajas: vi.fn().mockResolvedValue(0),
    totalResenasAltas: vi.fn().mockResolvedValue(0),
    totalSeguidores: vi.fn().mockResolvedValue(0),
    totalComunidades: vi.fn().mockResolvedValue(0),
    totalGenerosDistintos: vi.fn().mockResolvedValue(0),
    completadosUltimaSemana: vi.fn().mockResolvedValue(0),
  }

  it('debe retornar true si cumple condicion y no lo tiene', async () => {
    const logros = new UsuarioLogros('user-1', [])
    vi.mocked(metricasMock.totalAnimes).mockResolvedValue(55)
    expect(
      await logros.puedeDesbloquear(
        { id: 'logro-1', nombre: '50 Animes', condicion: 'ANIMES_50' },
        metricasMock
      )
    ).toBe(true)
  })

  it('debe retornar false si no cumple condicion', async () => {
    const logros = new UsuarioLogros('user-1', [])
    vi.mocked(metricasMock.totalAnimes).mockResolvedValue(10)
    expect(
      await logros.puedeDesbloquear(
        { id: 'logro-1', nombre: '50 Animes', condicion: 'ANIMES_50' },
        metricasMock
      )
    ).toBe(false)
  })

  it('debe retornar false si ya tiene el logro, aunque cumpla', async () => {
    const logros = new UsuarioLogros('user-1', [
      { id: '1', logroId: 'logro-1', usuarioId: 'user-1', desbloqueadoEn: new Date() },
    ])
    vi.mocked(metricasMock.totalAnimes).mockResolvedValue(55)
    expect(
      await logros.puedeDesbloquear(
        { id: 'logro-1', nombre: '50 Animes', condicion: 'ANIMES_50' },
        metricasMock
      )
    ).toBe(false)
  })
})
