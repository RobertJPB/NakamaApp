import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { useBiblioteca } from '../../../hooks/useBiblioteca'
import { bibliotecaApi } from '../api'

vi.mock('../api', () => ({
  bibliotecaApi: {
    getLista: vi.fn(),
    getStats: vi.fn(),
    getColumnas: vi.fn(),
    agregar: vi.fn(),
    actualizar: vi.fn(),
    eliminar: vi.fn(),
    toggleFavorito: vi.fn(),
  },
}))

function mockAxiosResponse<T>(data: T): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { headers: new AxiosHeaders() },
  }
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('Flujo de Biblioteca: useBiblioteca hook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('carga la lista, estadísticas y columnas del usuario autenticado', async () => {
    vi.mocked(bibliotecaApi.getLista).mockResolvedValueOnce(
      mockAxiosResponse({ lista: [{ animeId: 'a1', titulo: 'Naruto', estado: 'VIENDO' }] })
    )
    vi.mocked(bibliotecaApi.getStats).mockResolvedValueOnce(
      mockAxiosResponse({ stats: { total: 10, viendo: 2 } })
    )
    vi.mocked(bibliotecaApi.getColumnas).mockResolvedValueOnce(
      mockAxiosResponse({ columnas: [{ id: 'col1', nombre: 'Favoritos de Acción' }] })
    )

    const { result } = renderHook(() => useBiblioteca('user-123'), {
      wrapper: createWrapper(),
    })

    await waitFor(() => {
      expect(result.current.lista).toHaveLength(1)
    })

    expect(result.current.lista[0].titulo).toBe('Naruto')
    expect(result.current.stats).toEqual({ total: 10, viendo: 2 })
    expect(result.current.columnas).toHaveLength(1)
  })

  it('agrega un anime a la biblioteca y actualiza la lista', async () => {
    vi.mocked(bibliotecaApi.getLista).mockResolvedValue(
      mockAxiosResponse({ lista: [] })
    )
    vi.mocked(bibliotecaApi.getStats).mockResolvedValue(
      mockAxiosResponse({ stats: null })
    )
    vi.mocked(bibliotecaApi.getColumnas).mockResolvedValue(
      mockAxiosResponse({ columnas: [] })
    )
    vi.mocked(bibliotecaApi.agregar).mockResolvedValueOnce(
      mockAxiosResponse({ success: true })
    )

    const { result } = renderHook(() => useBiblioteca('user-123'), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      await result.current.agregar('anime-456', 'VIENDO')
    })

    expect(bibliotecaApi.agregar).toHaveBeenCalledWith({
      animeId: 'anime-456',
      estado: 'VIENDO',
      propietarioId: undefined,
    })
  })

  it('elimina un anime de la biblioteca', async () => {
    vi.mocked(bibliotecaApi.getLista).mockResolvedValue(
      mockAxiosResponse({ lista: [] })
    )
    vi.mocked(bibliotecaApi.getStats).mockResolvedValue(
      mockAxiosResponse({ stats: null })
    )
    vi.mocked(bibliotecaApi.getColumnas).mockResolvedValue(
      mockAxiosResponse({ columnas: [] })
    )
    vi.mocked(bibliotecaApi.eliminar).mockResolvedValueOnce(
      mockAxiosResponse({ success: true })
    )

    const { result } = renderHook(() => useBiblioteca('user-123'), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      await result.current.eliminar('anime-456')
    })

    expect(bibliotecaApi.eliminar).toHaveBeenCalledWith('anime-456', {
      propietarioId: undefined,
      estado: undefined,
    })
  })

  it('alterna el estado de favorito de un anime', async () => {
    vi.mocked(bibliotecaApi.getLista).mockResolvedValue(
      mockAxiosResponse({ lista: [] })
    )
    vi.mocked(bibliotecaApi.getStats).mockResolvedValue(
      mockAxiosResponse({ stats: null })
    )
    vi.mocked(bibliotecaApi.getColumnas).mockResolvedValue(
      mockAxiosResponse({ columnas: [] })
    )
    vi.mocked(bibliotecaApi.toggleFavorito).mockResolvedValueOnce(
      mockAxiosResponse({ esFavorito: true })
    )

    const { result } = renderHook(() => useBiblioteca('user-123'), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      const res = await result.current.toggleFavorito('anime-789')
      expect(res).toBe(true)
    })

    expect(bibliotecaApi.toggleFavorito).toHaveBeenCalledWith('anime-789')
  })
})
