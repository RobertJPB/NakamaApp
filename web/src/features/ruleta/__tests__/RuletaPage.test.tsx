import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RuletaPage } from '../pages/RuletaPage'

vi.mock('../../../components/shared/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
vi.mock('../../../hooks/useAuth', () => ({ useAuth: () => ({ usuario: { id: 'u1' } }) }))
vi.mock('../../../hooks/useBiblioteca', () => {
  const lista: unknown[] = []
  const columnas: unknown[] = []
  return { useBiblioteca: () => ({ lista, columnas, cargando: false }) }
})
vi.mock('../api', () => ({
  ruletaApi: {
    populares: vi.fn(async () => ({
      data: Array.from({ length: 8 }, (_, i) => ({
        externalId: `a${i}`, titulo: `Anime ${i}`, imagenUrl: '', tipo: 'TV', anio: 2020,
      })),
    })),
  },
}))

describe('RuletaPage', () => {
  it('al terminar de girar se queda en el ganador y no vuelve al inicio', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RuletaPage />
      </QueryClientProvider>
    )

    // Espera a que carguen los animes (antes el botón está deshabilitado)
    await screen.findAllByAltText('Portada')
    fireEvent.click(screen.getByRole('button', { name: 'Girar Ruleta' }))
    expect(screen.getByRole('button', { name: 'La suerte está echada...' })).toBeDefined()

    // Termina el giro: el botón cambia a "Volver a Tirar"
    await screen.findByRole('button', { name: 'Volver a Tirar' }, { timeout: 8000 })

    // La ruleta sigue desplazada hasta el ganador (posición 60 × 136px) con los 65 elementos
    const carrusel = screen.getAllByAltText('Portada')[0].parentElement!.parentElement as HTMLElement
    expect(carrusel.style.transform).toBe('translate3d(0, -8160px, 0)')
    expect(screen.getAllByAltText('Portada')).toHaveLength(65)

    // Y no se resetea justo después
    await new Promise(r => setTimeout(r, 300))
    await waitFor(() => expect(carrusel.style.transform).toBe('translate3d(0, -8160px, 0)'))
  }, 15000)
})
