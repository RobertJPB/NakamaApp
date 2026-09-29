import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import { CookieConsent } from '../CookieConsent'

describe('CookieConsent', () => {
  beforeEach(() => {
    localStorage.clear()
    // Mock window.location
    Object.defineProperty(window, 'location', {
      value: { pathname: '/' },
      writable: true
    })
  })

  it('se muestra inicialmente cuando no hay consentimiento', () => {
    render(<CookieConsent />)
    expect(screen.getByText(/Usamos cookies/)).toBeDefined()
  })

  it('no se muestra si la ruta no es /', () => {
    window.location.pathname = '/perfil'
    const { container } = render(<CookieConsent />)
    expect(container.firstChild).toBeNull()
  })

  it('oculta el aviso y guarda en localStorage al aceptar', () => {
    render(<CookieConsent />)
    const btn = screen.getByText('Aceptar')
    fireEvent.click(btn)
    
    expect(localStorage.getItem('nakama_cookie_consent')).toBe('accepted')
    expect(screen.queryByText(/Usamos cookies/)).toBeNull()
  })

  it('oculta el aviso y guarda en localStorage al rechazar', () => {
    render(<CookieConsent />)
    const btn = screen.getByText('Rechazar')
    fireEvent.click(btn)
    
    expect(localStorage.getItem('nakama_cookie_consent')).toBe('declined')
    expect(screen.queryByText(/Usamos cookies/)).toBeNull()
  })
})
