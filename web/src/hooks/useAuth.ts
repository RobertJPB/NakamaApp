import { useAuthStore } from '../store/authStore'
import { supabase }     from '../lib/supabase'
import { openOAuthUrl, isNativePlatform } from '../lib/capacitor'

export function useAuth() {
  const { usuario, cargando, signOut } = useAuthStore()

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
  }

  const signUp = async (email: string, password: string, username: string, nombre: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
          nombre,
        }
      }
    })
    if (error) throw new Error(error.message)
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
        flowType: 'pkce',
        queryParams: {
          access_type: 'offline',
          prompt: 'consent'
        }
      } as Parameters<typeof supabase.auth.signInWithOAuth>[0]['options']
    })

    if (error) {
      throw new Error(error.message || 'No se pudo iniciar sesión con Google')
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
        flowType: 'pkce',
      } as Parameters<typeof supabase.auth.signInWithOAuth>[0]['options']
    })

    if (error) {
      throw new Error(error.message || 'No se pudo iniciar sesión con Apple')
    }

    if (data?.url) {
      await openOAuthUrl(data.url)
      return
    }

    throw new Error('No se pudo iniciar sesión con Apple')
  }

  return { usuario, cargando, signIn, signUp, signInWithGoogle, signInWithApple, signOut, estaAutenticado: !!usuario }
}
