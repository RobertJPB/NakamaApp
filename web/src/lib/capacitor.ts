import { Capacitor } from '@capacitor/core'
import { supabase } from './supabase'

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform()

/**
 * Abre la URL de OAuth en el navegador nativo si corre en Capacitor o en la ventana actual en web.
 */
export async function openOAuthUrl(url: string): Promise<void> {
  if (isNativePlatform()) {
    try {
      // Dinámico para no fallar en entornos web sin los plugins nativos
      const { Browser } = await import('@capacitor/browser')
      await Browser.open({ url })
      return
    } catch {
      window.location.href = url
      return
    }
  }
  window.location.replace(url)
}

/**
 * Inicializa el escuchador de deep links para Capacitor (com.nakama.app://auth)
 */
export async function initCapacitorDeepLinks(): Promise<void> {
  if (!isNativePlatform()) return

  try {
    const { App } = await import('@capacitor/app')
    const { Browser } = await import('@capacitor/browser')

    App.addListener('appUrlOpen', async (event: { url: string }) => {
      // Cerrar el navegador del sistema tras recibir la redirección del deep link
      try {
        await Browser.close()
      } catch {
        /* ignorar */
      }

      if (event.url.includes('access_token') || event.url.includes('refresh_token') || event.url.includes('code')) {
        const urlObj = new URL(event.url)
        const hash = urlObj.hash
        if (hash) {
          const params = new URLSearchParams(hash.replace('#', '?'))
          const accessToken = params.get('access_token')
          const refreshToken = params.get('refresh_token')

          if (accessToken && refreshToken) {
            await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            })
          }
        }
      }
    })
  } catch {
    /* ignorar si no se pudo cargar el plugin de capacitor */
  }
}
