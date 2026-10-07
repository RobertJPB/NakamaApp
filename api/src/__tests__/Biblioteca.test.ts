import { describe, it, expect, vi } from 'vitest'
import { AgregarALista } from '../application/usecases/biblioteca/AgregarALista'
import { EliminarDeLista } from '../application/usecases/biblioteca/EliminarDeLista'
import { IListaRepository } from '../domain/repositories/IListaRepository'
import { ListaItemDTO } from '../application/dto/biblioteca/ListaItemDTO'

const ENTRADA_MOCK: ListaItemDTO = {
  id: 'e1',
  usuarioId: 'u1',
  animeId: 'a1',
  estados: ['viendo'],
  episodiosVistos: 3,
  esFavorito: false,
  esPrivada: false,
  actualizadoEn: new Date(),
}

const makeListaRepo = (overrides: Partial<IListaRepository> = {}): IListaRepository => ({
  findByUsuario: vi.fn().mockResolvedValue([]),
  findEntrada: vi.fn().mockResolvedValue(null),
  upsert: vi.fn().mockResolvedValue({ ...ENTRADA_MOCK }),
  delete: vi.fn().mockResolvedValue(undefined),
  getStats: vi.fn().mockResolvedValue({}),
  getParaRuleta: vi.fn().mockResolvedValue([]),
  countByAnimeAndState: vi.fn().mockResolvedValue(0),
  ...overrides,
})

// ─── AgregarALista ───────────────────────────────────────────────────────────

describe('AgregarALista', () => {
  it('agrega el estado si el anime no está en la lista', async () => {
    const upsert = vi.fn().mockResolvedValue({ ...ENTRADA_MOCK, estados: ['pendiente'] })
    const repo = makeListaRepo({ findEntrada: vi.fn().mockResolvedValue(null), upsert })
    const uc = new AgregarALista(repo)

    await uc.execute({ usuarioId: 'u1', animeId: 'a1', estado: 'pendiente' })

    const llamada = upsert.mock.calls[0][0]
    expect(llamada.estados).toContain('pendiente')
  })

  it('añade el estado si el anime ya tiene otros estados', async () => {
    const upsert = vi.fn().mockResolvedValue({ ...ENTRADA_MOCK, estados: ['viendo', 'favorito'] })
    const entradaExistente = { ...ENTRADA_MOCK, estados: ['viendo'] }
    const repo = makeListaRepo({ findEntrada: vi.fn().mockResolvedValue(entradaExistente), upsert })
    const uc = new AgregarALista(repo)

    await uc.execute({ usuarioId: 'u1', animeId: 'a1', estado: 'favorito' })

    const llamada = upsert.mock.calls[0][0]
    expect(llamada.estados).toContain('viendo')
    expect(llamada.estados).toContain('favorito')
  })

  it('elimina el estado si ya existe (toggle)', async () => {
    const upsert = vi.fn().mockResolvedValue({ ...ENTRADA_MOCK, estados: [] })
    const entradaExistente = { ...ENTRADA_MOCK, estados: ['viendo'] }
    const repo = makeListaRepo({ findEntrada: vi.fn().mockResolvedValue(entradaExistente), upsert })
    const uc = new AgregarALista(repo)

    await uc.execute({ usuarioId: 'u1', animeId: 'a1', estado: 'viendo' })

    const llamada = upsert.mock.calls[0][0]
    expect(llamada.estados).not.toContain('viendo')
  })

  it('respeta episodiosVistos de la entrada existente si no se pasan', async () => {
    const upsert = vi.fn().mockResolvedValue(ENTRADA_MOCK)
    const entradaExistente = { ...ENTRADA_MOCK, episodiosVistos: 7 }
    const repo = makeListaRepo({ findEntrada: vi.fn().mockResolvedValue(entradaExistente), upsert })
    const uc = new AgregarALista(repo)

    await uc.execute({ usuarioId: 'u1', animeId: 'a1', estado: 'completado' })

    const llamada = upsert.mock.calls[0][0]
    expect(llamada.episodiosVistos).toBe(7)
  })

  it('sobreescribe episodiosVistos si se pasan en el DTO', async () => {
    const upsert = vi.fn().mockResolvedValue(ENTRADA_MOCK)
    const entradaExistente = { ...ENTRADA_MOCK, episodiosVistos: 7 }
    const repo = makeListaRepo({ findEntrada: vi.fn().mockResolvedValue(entradaExistente), upsert })
    const uc = new AgregarALista(repo)

    await uc.execute({ usuarioId: 'u1', animeId: 'a1', estado: 'viendo', episodiosVistos: 12 })

    const llamada = upsert.mock.calls[0][0]
    expect(llamada.episodiosVistos).toBe(12)
  })
})

// ─── EliminarDeLista ─────────────────────────────────────────────────────────

describe('EliminarDeLista', () => {
  it('lanza 404 si el anime no está en la lista del usuario', async () => {
    const repo = makeListaRepo({ findEntrada: vi.fn().mockResolvedValue(null) })
    const uc = new EliminarDeLista(repo)
    await expect(uc.execute({ usuarioId: 'u1', animeId: 'no-esta' })).rejects.toMatchObject({
      statusCode: 404,
    })
  })

  it('llama a delete con los parámetros correctos si la entrada existe', async () => {
    const del = vi.fn().mockResolvedValue(undefined)
    const repo = makeListaRepo({
      findEntrada: vi.fn().mockResolvedValue(ENTRADA_MOCK),
      delete: del,
    })
    const uc = new EliminarDeLista(repo)

    await uc.execute({ usuarioId: 'u1', animeId: 'a1' })

    expect(del).toHaveBeenCalledWith('u1', 'a1')
  })

  it('no llama a delete si la entrada no existe', async () => {
    const del = vi.fn()
    const repo = makeListaRepo({ findEntrada: vi.fn().mockResolvedValue(null), delete: del })
    const uc = new EliminarDeLista(repo)

    await expect(uc.execute({ usuarioId: 'u1', animeId: 'a1' })).rejects.toThrow()
    expect(del).not.toHaveBeenCalled()
  })
})
