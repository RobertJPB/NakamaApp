import { Capacitor } from '@capacitor/core'
import { supabase } from './supabase'

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform()
export const isIOS = (): boolean => Capacitor.getPlatform() === 'ios'
export const isAndroid = (): boolean => Capacitor.getPlatform() === 'android'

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

      const urlStr = event.url
      if (urlStr) {
        const urlObj = new URL(urlStr)
        const searchParams = new URLSearchParams(urlObj.search)
        const hashParams = new URLSearchParams(urlObj.hash.startsWith('#') ? urlObj.hash.slice(1) : urlObj.hash)

        const code = searchParams.get('code') || hashParams.get('code')
        if (code) {
          await supabase.auth.exchangeCodeForSession(code)
        } else {
          const accessToken = searchParams.get('access_token') || hashParams.get('access_token')
          const refreshToken = searchParams.get('refresh_token') || hashParams.get('refresh_token')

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
