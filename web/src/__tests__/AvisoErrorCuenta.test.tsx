import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

const mockSignOut = vi.fn()
let mockErrorCuenta = false

vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn((selector: (s: unknown) => unknown) =>
    selector({ errorCuenta: mockErrorCuenta, signOut: mockSignOut })
  ),
}))

import { AvisoErrorCuenta } from '../components/shared/AvisoErrorCuenta'

describe('AvisoErrorCuenta', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockErrorCuenta = false
  })

  it('no muestra nada si la cuenta se cargó bien', () => {
    const { container } = render(<AvisoErrorCuenta />)
    expect(container).toBeEmptyDOMElement()
  })

  it('avisa del error y permite cerrar sesión', () => {
    mockErrorCuenta = true
    render(<AvisoErrorCuenta />)
    expect(screen.getByRole('alert')).toHaveTextContent('No hemos podido cargar tu cuenta')
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(mockSignOut).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})
