/**
 * Tests unitarios para ReaceptarTerminosModal.
 *
 * Verifica:
 * - No renderiza cuando usuario es null o no necesita re-aceptar
 * - Renderiza el modal con los textos y checkboxes correctos
 * - El botón de "Aceptar" está deshabilitado hasta marcar ambos checkboxes
 * - Cerrar sesión llama a signOut
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'

// ── mocks ─────────────────────────────────────────────────────────────────────

const mockSignOut = vi.fn()
const mockSetUsuario = vi.fn()
let mockUsuario: Record<string, unknown> | null = null

vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn((selector?: (s: unknown) => unknown) => {
    const state = {
      usuario: mockUsuario,
      setUsuario: mockSetUsuario,
      signOut: mockSignOut,
    }
    if (typeof selector === 'function') return selector(state)
    return state
  }),
}))

vi.mock('../features/configuracion/api', () => ({
  configuracionApi: {
    aceptarTerminos: vi.fn().mockResolvedValue({}),
  },
}))

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

import { ReaceptarTerminosModal } from '../components/shared/ReaceptarTerminosModal'

// ── helpers ────────────────────────────────────────────────────────────────────

function renderModal() {
  return render(
    <BrowserRouter>
      <ReaceptarTerminosModal />
    </BrowserRouter>
  )
}

// ── suite ─────────────────────────────────────────────────────────────────────

describe('ReaceptarTerminosModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUsuario = null
  })

  it('no renderiza nada cuando usuario es null', () => {
    mockUsuario = null
    const { container } = renderModal()
    expect(container.firstChild).toBeNull()
  })

  it('no renderiza nada cuando necesitaReaceptarTerminos es false', () => {
    mockUsuario = { id: 'u1', username: 'test', necesitaReaceptarTerminos: false }
    const { container } = renderModal()
    expect(container.firstChild).toBeNull()
  })

  it('renderiza el modal cuando necesitaReaceptarTerminos es true', () => {
    mockUsuario = { id: 'u1', username: 'test', necesitaReaceptarTerminos: true }
    renderModal()
    expect(screen.getByTestId('reaceptar-terminos-modal')).toBeInTheDocument()
    expect(screen.getByText(/Actualización de Términos Legales/i)).toBeInTheDocument()
  })

  it('el botón "Aceptar y continuar" está deshabilitado inicialmente', () => {
    mockUsuario = { id: 'u1', username: 'test', necesitaReaceptarTerminos: true }
    renderModal()
    const btn = screen.getByRole('button', { name: /Aceptar y continuar/i })
    expect(btn).toBeDisabled()
  })

  it('el botón sigue deshabilitado si solo se marca un checkbox', () => {
    mockUsuario = { id: 'u1', username: 'test', necesitaReaceptarTerminos: true }
    renderModal()
    const checkboxes = screen.getAllByRole('checkbox')
    fireEvent.click(checkboxes[0]) // solo términos
    const btn = screen.getByRole('button', { name: /Aceptar y continuar/i })
    expect(btn).toBeDisabled()
  })

  it('el botón se habilita al marcar ambos checkboxes', () => {
    mockUsuario = { id: 'u1', username: 'test', necesitaReaceptarTerminos: true }
    renderModal()
    const checkboxes = screen.getAllByRole('checkbox')
    fireEvent.click(checkboxes[0])
    fireEvent.click(checkboxes[1])
    const btn = screen.getByRole('button', { name: /Aceptar y continuar/i })
    expect(btn).not.toBeDisabled()
  })

  it('el botón "Salir" llama a signOut', () => {
    mockUsuario = { id: 'u1', username: 'test', necesitaReaceptarTerminos: true }
    renderModal()
    const salirBtn = screen.getByTitle('Cerrar sesión')
    fireEvent.click(salirBtn)
    expect(mockSignOut).toHaveBeenCalledOnce()
  })

  it('muestra los links a /terminos y /privacidad', () => {
    mockUsuario = { id: 'u1', username: 'test', necesitaReaceptarTerminos: true }
    renderModal()
    expect(screen.getByRole('link', { name: /Términos y Condiciones/i })).toHaveAttribute(
      'href',
      '/terminos'
    )
    expect(screen.getByRole('link', { name: /Política de Privacidad/i })).toHaveAttribute(
      'href',
      '/privacidad'
    )
  })
})
