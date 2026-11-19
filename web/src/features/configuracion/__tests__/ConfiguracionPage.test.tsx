import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfiguracionPage } from '../pages/ConfiguracionPage'

const { usuario } = vi.hoisted(() => ({
  usuario: { id: 'u1', username: 'otaku', nombreDisplay: 'Otaku', bio: 'ola carebola' },
}))

vi.mock('../api', () => ({
  configuracionApi: {
    getMe: vi.fn().mockResolvedValue({ data: usuario }),
    actualizarMe: vi.fn().mockResolvedValue({ data: { ...usuario, bannerUrl: '/banners/anime2.png' } }),
  },
}))

vi.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({ usuario, estaAutenticado: true, signOut: vi.fn() }),
}))

vi.mock('../../../store/authStore', () => ({
  useAuthStore: (sel: (s: unknown) => unknown) => sel({ setUsuario: vi.fn() }),
}))

vi.mock('../../../components/shared/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

describe('ConfiguracionPage', () => {
  it('al guardar marca como desactualizado el perfil en caché para que se vea sin recargar', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } } })
    // Perfil ya visitado y en caché con el banner viejo
    queryClient.setQueryData(['perfil', 'otaku'], { ...usuario, bannerUrl: '' })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter><ConfiguracionPage /></MemoryRouter>
      </QueryClientProvider>
    )

    expect(queryClient.getQueryState(['perfil', 'otaku'])?.isInvalidated).toBe(false)
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => {
      expect(queryClient.getQueryState(['perfil', 'otaku'])?.isInvalidated).toBe(true)
    })
  })
})
