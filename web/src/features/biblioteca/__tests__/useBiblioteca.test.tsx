import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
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
    vi.mocked(bibliotecaApi.getLista).mockResolvedValueOnce({
      data: { lista: [{ animeId: 'a1', titulo: 'Naruto', estado: 'VIENDO' }] },
    } as any)
    vi.mocked(bibliotecaApi.getStats).mockResolvedValueOnce({
      data: { stats: { total: 10, viendo: 2 } },
    } as any)
    vi.mocked(bibliotecaApi.getColumnas).mockResolvedValueOnce({
      data: { columnas: [{ id: 'col1', nombre: 'Favoritos de Acción' }] },
    } as any)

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
    vi.mocked(bibliotecaApi.getLista).mockResolvedValue({
      data: { lista: [] },
    } as any)
    vi.mocked(bibliotecaApi.getStats).mockResolvedValue({
      data: { stats: null },
    } as any)
    vi.mocked(bibliotecaApi.getColumnas).mockResolvedValue({
      data: { columnas: [] },
    } as any)
    vi.mocked(bibliotecaApi.agregar).mockResolvedValueOnce({ data: { success: true } } as any)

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
    vi.mocked(bibliotecaApi.getLista).mockResolvedValue({
      data: { lista: [] },
    } as any)
    vi.mocked(bibliotecaApi.getStats).mockResolvedValue({
      data: { stats: null },
    } as any)
    vi.mocked(bibliotecaApi.getColumnas).mockResolvedValue({
      data: { columnas: [] },
    } as any)
    vi.mocked(bibliotecaApi.eliminar).mockResolvedValueOnce({ data: { success: true } } as any)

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
    vi.mocked(bibliotecaApi.getLista).mockResolvedValue({
      data: { lista: [] },
    } as any)
    vi.mocked(bibliotecaApi.getStats).mockResolvedValue({
      data: { stats: null },
    } as any)
    vi.mocked(bibliotecaApi.getColumnas).mockResolvedValue({
      data: { columnas: [] },
    } as any)
    vi.mocked(bibliotecaApi.toggleFavorito).mockResolvedValueOnce({
      data: { esFavorito: true },
    } as any)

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
