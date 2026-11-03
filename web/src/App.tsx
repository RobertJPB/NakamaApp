import React, { useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { AppRouter }      from './router'
import { useAuthStore }   from './store/authStore'
import { supabase }       from './lib/supabase'
import { configuracionApi } from './features/configuracion/api'
import { CookieConsent }    from './components/shared/CookieConsent'
import { ReaceptarTerminosModal } from './components/shared/ReaceptarTerminosModal'
import './styles/variables.css'



import { useTheme }       from './hooks/useTheme'
import { UsuarioAutenticado } from './store/authStore'
import { initCapacitorDeepLinks } from './lib/capacitor'

const App: React.FC = () => {
  const setUsuario = useAuthStore(s => s.setUsuario)
  useTheme() // Inicializa el tema global desde localStorage

  useEffect(() => {
    const syncUsuario = async (sessionUser: { id: string, email?: string, created_at?: string, user_metadata?: { username?: string, nombre?: string, full_name?: string, avatar?: string } } | null) => {
      if (!sessionUser) {
        setUsuario(null)
        return
      }

      try {
        let backendUser = null;
        let attempts = 0;
        while (attempts < 3) {
          try {
            const { data } = await configuracionApi.getMe()
            backendUser = data;
            break;
          } catch (error: unknown) {
            const e = error as { response?: { status?: number } };
            const isNetworkOrServerError = !e.response || (e.response.status ?? 500) >= 500;
            if (e.response?.status === 404 || isNetworkOrServerError) {
              attempts++;
              if (attempts >= 3) throw e;
              await new Promise(r => setTimeout(r, 1500)); // wait 1.5s
            } else {
              throw e;
            }
          }
        }

        const merged = {
          ...sessionUser,
          ...backendUser,
          user_metadata: {
            ...sessionUser.user_metadata,
            username: backendUser.username,
            nombre: backendUser.nombreDisplay,
            avatar: backendUser.avatarUrl,
          }
        }
        setUsuario(merged)



      } catch {
        // Fallback robusto para evitar que RequireProfile mande al usuario a /perfil/editar por error de conexión
        const currentState = useAuthStore.getState().usuario;
        if (sessionUser) {
          if (currentState) {
            setUsuario(currentState)
          } else {
            const fbName = sessionUser.user_metadata?.nombre || sessionUser.user_metadata?.full_name || null
            const fallbackUsername = sessionUser.user_metadata?.username || sessionUser.email?.split('@')[0] || `user_${sessionUser.id.substring(0, 6)}`
            const fallbackUser: UsuarioAutenticado = {
              id: sessionUser.id,
              username: fallbackUsername,
              nombreDisplay: fbName || 'Usuario',
              avatarUrl: sessionUser.user_metadata?.avatar || null,
              creadoEn: sessionUser.created_at || new Date().toISOString(),
              totalSeguidores: 0,
              totalSiguiendo: 0,
              totalAnimesLista: 0,
              totalResenas: 0,
              email: sessionUser.email,
            }
            setUsuario(fallbackUser)
          }
        }
      }
    }

    initCapacitorDeepLinks()

    // Sincronizar sesión de Supabase con el store global
    supabase.auth.getSession()
      .then(({ data }) => {
        syncUsuario(data.session?.user ?? null)
      })
      .catch(() => {
        syncUsuario(null)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        // supabase-js espera a este callback con el lock de auth tomado: llamar a getSession()
        // (lo hace el interceptor de axios en getMe) dentro de él deja el login colgado.
        // Se difiere para que el lock se libere antes.
        setTimeout(() => { syncUsuario(session?.user ?? null) }, 0)
      }
    )
    return () => subscription.unsubscribe()
  }, [setUsuario])

  return (
    <>
      <CookieConsent />
      <ReaceptarTerminosModal />
      <Toaster />
      <AppRouter />
    </>
  )
}

export default App
