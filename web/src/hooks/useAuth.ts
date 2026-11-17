import { useAuthStore } from '../store/authStore'
import { supabase }     from '../lib/supabase'
import { openOAuthUrl, isNativePlatform } from '../lib/capacitor'
import { ErrorAuth } from '../lib/erroresAuth'

export function useAuth() {
  const { usuario, cargando, signOut } = useAuthStore()

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new ErrorAuth(error, 'No se pudo iniciar sesión. Inténtalo de nuevo.')
  }

  const signUp = async (
    email: string,
    password: string,
    username: string,
    nombre: string,
    edadConfirmada: boolean,
    captchaToken?: string
  ) => {
    if (!edadConfirmada) {
      throw new ErrorAuth(null, 'Debes confirmar que cumples con la edad mínima requerida para crear una cuenta')
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        ...(captchaToken ? { captchaToken } : {}),
        data: {
          username,
          nombre,
          edad_confirmada: edadConfirmada,
        },
      },
    })
    if (error) throw new ErrorAuth(error, 'No se pudo crear la cuenta. Inténtalo de nuevo.')
  }

  const getRedirectUrl = () => {
    if (import.meta.env.VITE_AUTH_REDIRECT_URL) return import.meta.env.VITE_AUTH_REDIRECT_URL
    if (isNativePlatform()) return 'com.nakama.app://auth'
    return `${window.location.origin}/auth`
  }

  const signInWithGoogle = async () => {
    const redirectTo = getRedirectUrl()

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent'
        }
      }
    })

    if (error) {
      throw new ErrorAuth(error, 'No se pudo iniciar sesión con Google')
    }

    if (data?.url) {
      await openOAuthUrl(data.url)
      return
    }

    throw new Error('No se pudo iniciar sesión con Google')
  }

  const signInWithApple = async () => {
    const redirectTo = getRedirectUrl()

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'apple',
      options: {
        redirectTo,
      }
    })

    if (error) {
      throw new ErrorAuth(error, 'No se pudo iniciar sesión con Apple')
    }

    if (data?.url) {
      await openOAuthUrl(data.url)
      return
    }

    throw new Error('No se pudo iniciar sesión con Apple')
  }

  return { usuario, cargando, signIn, signUp, signInWithGoogle, signInWithApple, signOut, estaAutenticado: !!usuario }
}
