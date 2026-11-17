import { useEffect } from 'react'

export type Theme = 'dark'

/**
 * Nakama solo tiene tema oscuro. Este hook deja el documento en oscuro aunque el sistema
 * del usuario esté en claro o tenga guardado el tema claro de versiones anteriores.
 */
export function useTheme() {
  useEffect(() => {
    document.documentElement.removeAttribute('data-theme')
    try {
      localStorage.removeItem('nakama_theme')
    } catch {
      // sin almacenamiento: no hay nada que limpiar
    }
  }, [])

  return { theme: 'dark' as Theme }
}
