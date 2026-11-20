import React, { useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { AppRouter }      from './router'
import { useAuthStore }   from './store/authStore'
import { supabase }       from './lib/supabase'
import { configuracionApi } from './features/configuracion/api'
import { CookieConsent }    from './components/shared/CookieConsent'
import { ReaceptarTerminosModal } from './components/shared/ReaceptarTerminosModal'
import { AvisoErrorCuenta } from './components/shared/AvisoErrorCuenta'
import './styles/variables.css'



import { useTheme }       from './hooks/useTheme'
import { initCapacitorDeepLinks } from './lib/capacitor'

const App: React.FC = () => {
  const setUsuario = useAuthStore(s => s.setUsuario)
  const setErrorCuenta = useAuthStore(s => s.setErrorCuenta)
  useTheme() // Inicializa el tema global desde localStorage

  useEffect(() => {
    const syncUsuario = async (sessionUser: { id: string, email?: string, created_at?: string, user_metadata?: { username?: string, nombre?: string, full_name?: string, avatar?: string } } | null) => {
      if (!sessionUser) {
        setUsuario(null)
        setErrorCuenta(false)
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
        // No se ha podido cargar la cuenta. Si ya teníamos los datos reales (fallo puntual a
        // mitad de sesión) se conservan; si no, NO se inventa un usuario a partir del email:
        // eso enseñaba un @nombre que no existe y su perfil daba "Este usuario no existe".
        // Se avisa con AvisoErrorCuenta y la app se ve como sin sesión hasta reintentar.
        const currentState = useAuthStore.getState().usuario
        if (currentState) {
          setUsuario(currentState)
        } else {
          setUsuario(null)
          setErrorCuenta(true)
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
  }, [setUsuario, setErrorCuenta])

  return (
    <>
      <CookieConsent />
      <ReaceptarTerminosModal />
      <AvisoErrorCuenta />
      <Toaster />
      <AppRouter />
    </>
  )
}

export default App
