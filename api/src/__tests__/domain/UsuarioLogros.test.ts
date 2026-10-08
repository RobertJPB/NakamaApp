import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  UsuarioLogros,
  IMetricasUsuario,
  LogroDefinicionProps,
} from '../../domain/entities/UsuarioLogros'

describe('UsuarioLogros Entity', () => {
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

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('tieneLogro returns true si el logro estǭ adquirido', () => {
    const usuarioLogros = new UsuarioLogros('user1', [
      { id: '1', logroId: 'logro1', usuarioId: 'user1', desbloqueadoEn: new Date() },
    ])
    expect(usuarioLogros.tieneLogro('logro1')).toBe(true)
    expect(usuarioLogros.tieneLogro('logro2')).toBe(false)
  })

  describe('puedeDesbloquear', () => {
    const crearLogro = (condicion: string): LogroDefinicionProps => ({
      id: 'logro-id',
      nombre: 'Test',
      condicion,
    })

    const usuarioSinLogros = new UsuarioLogros('user1', [])

    it('retorna false si ya lo tiene', async () => {
      const usuarioLogros = new UsuarioLogros('user1', [
        { id: '1', logroId: 'logro-id', usuarioId: 'user1', desbloqueadoEn: new Date() },
      ])
      const logro = crearLogro('CUENTA_CREADA')
      expect(await usuarioLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
    })

    it('CUENTA_CREADA siempre es true si no lo tiene', async () => {
      expect(
        await usuarioSinLogros.puedeDesbloquear(crearLogro('CUENTA_CREADA'), metricasMock)
      ).toBe(true)
    })

    it('PRIMER_ANIME', async () => {
      const logro = crearLogro('PRIMER_ANIME')
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalAnimes as import('vitest').Mock).mockResolvedValue(1)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('ANIMES_50', async () => {
      const logro = crearLogro('ANIMES_50')
      ;(metricasMock.totalAnimes as import('vitest').Mock).mockResolvedValue(49)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalAnimes as import('vitest').Mock).mockResolvedValue(50)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('COMPLETADOS_20', async () => {
      const logro = crearLogro('COMPLETADOS_20')
      ;(metricasMock.totalCompletados as import('vitest').Mock).mockResolvedValue(19)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalCompletados as import('vitest').Mock).mockResolvedValue(20)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('COMPLETADOS_100', async () => {
      const logro = crearLogro('COMPLETADOS_100')
      ;(metricasMock.totalCompletados as import('vitest').Mock).mockResolvedValue(99)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalCompletados as import('vitest').Mock).mockResolvedValue(100)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('DROPPED_5', async () => {
      const logro = crearLogro('DROPPED_5')
      ;(metricasMock.totalAbandonados as import('vitest').Mock).mockResolvedValue(4)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalAbandonados as import('vitest').Mock).mockResolvedValue(5)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('VIENDO_MENOS_5', async () => {
      const logro = crearLogro('VIENDO_MENOS_5')
      // No animes -> false
      ;(metricasMock.totalAnimes as import('vitest').Mock).mockResolvedValue(0)
      ;(metricasMock.totalViendo as import('vitest').Mock).mockResolvedValue(0)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)

      // Tiene animes y viendo < 5 -> true
      ;(metricasMock.totalAnimes as import('vitest').Mock).mockResolvedValue(10)
      ;(metricasMock.totalViendo as import('vitest').Mock).mockResolvedValue(4)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)

      // Tiene animes y viendo >= 5 -> false
      ;(metricasMock.totalAnimes as import('vitest').Mock).mockResolvedValue(10)
      ;(metricasMock.totalViendo as import('vitest').Mock).mockResolvedValue(5)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
    })

    it('PELICULAS_5', async () => {
      const logro = crearLogro('PELICULAS_5')
      ;(metricasMock.totalPeliculas as import('vitest').Mock).mockResolvedValue(4)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalPeliculas as import('vitest').Mock).mockResolvedValue(5)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('PRIMER_MANGA', async () => {
      const logro = crearLogro('PRIMER_MANGA')
      ;(metricasMock.totalMangas as import('vitest').Mock).mockResolvedValue(0)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalMangas as import('vitest').Mock).mockResolvedValue(1)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('PRIMERA_RESENA', async () => {
      const logro = crearLogro('PRIMERA_RESENA')
      ;(metricasMock.totalResenas as import('vitest').Mock).mockResolvedValue(0)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalResenas as import('vitest').Mock).mockResolvedValue(1)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('RESENAS_10', async () => {
      const logro = crearLogro('RESENAS_10')
      ;(metricasMock.totalResenas as import('vitest').Mock).mockResolvedValue(9)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalResenas as import('vitest').Mock).mockResolvedValue(10)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('RESENAS_BAJAS_3', async () => {
      const logro = crearLogro('RESENAS_BAJAS_3')
      ;(metricasMock.totalResenasBajas as import('vitest').Mock).mockResolvedValue(2)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalResenasBajas as import('vitest').Mock).mockResolvedValue(3)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('RESENAS_ALTAS_3', async () => {
      const logro = crearLogro('RESENAS_ALTAS_3')
      ;(metricasMock.totalResenasAltas as import('vitest').Mock).mockResolvedValue(2)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalResenasAltas as import('vitest').Mock).mockResolvedValue(3)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('SEGUIDORES_10', async () => {
      const logro = crearLogro('SEGUIDORES_10')
      ;(metricasMock.totalSeguidores as import('vitest').Mock).mockResolvedValue(9)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalSeguidores as import('vitest').Mock).mockResolvedValue(10)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('SEGUIDORES_50', async () => {
      const logro = crearLogro('SEGUIDORES_50')
      ;(metricasMock.totalSeguidores as import('vitest').Mock).mockResolvedValue(49)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalSeguidores as import('vitest').Mock).mockResolvedValue(50)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('SEGUIDORES_100', async () => {
      const logro = crearLogro('SEGUIDORES_100')
      ;(metricasMock.totalSeguidores as import('vitest').Mock).mockResolvedValue(99)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalSeguidores as import('vitest').Mock).mockResolvedValue(100)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('PRIMERA_COMUNIDAD', async () => {
      const logro = crearLogro('PRIMERA_COMUNIDAD')
      ;(metricasMock.totalComunidades as import('vitest').Mock).mockResolvedValue(0)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalComunidades as import('vitest').Mock).mockResolvedValue(1)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('COMUNIDADES_5', async () => {
      const logro = crearLogro('COMUNIDADES_5')
      ;(metricasMock.totalComunidades as import('vitest').Mock).mockResolvedValue(4)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalComunidades as import('vitest').Mock).mockResolvedValue(5)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('GENEROS_5', async () => {
      const logro = crearLogro('GENEROS_5')
      ;(metricasMock.totalGenerosDistintos as import('vitest').Mock).mockResolvedValue(4)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.totalGenerosDistintos as import('vitest').Mock).mockResolvedValue(5)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('COMPLETADOS_3_SEMANA', async () => {
      const logro = crearLogro('COMPLETADOS_3_SEMANA')
      ;(metricasMock.completadosUltimaSemana as import('vitest').Mock).mockResolvedValue(2)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
      ;(metricasMock.completadosUltimaSemana as import('vitest').Mock).mockResolvedValue(3)
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(true)
    })

    it('retorna false si la condicion es desconocida', async () => {
      const logro = crearLogro('UN_LOGRO_NUEVO')
      expect(await usuarioSinLogros.puedeDesbloquear(logro, metricasMock)).toBe(false)
    })
  })
})
