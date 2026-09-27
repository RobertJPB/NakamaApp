import React, { useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { AppRouter }      from './router'
import { useAuthStore }   from './store/authStore'
import { supabase }       from './lib/supabase'
import { api }            from './lib/axios'
import { CookieConsent }    from './components/shared/CookieConsent'
import './styles/variables.css'

// ─── Cache warm-up: fire API calls immediately on module load ─────────────────
// These run before React even renders — by the time the user sees the UI,
// data is already in cache or very close to arriving.
const warmUp = () => {
  const urls = [
    // HomePage (useAnimes hook uses params object, but cache key includes them)
    '/api/animes/populares',
    // DescubrirPage categories (exact URL strings)
    '/api/animes/populares?page=2',
    '/api/animes/populares?genero=Action',
    '/api/animes/populares?genero=Romance',
    '/api/animes/populares?anio=1998',
    // Feed
    '/api/feed',
  ]
  urls.forEach(url => api.get(url).catch(() => {}))
  
  // Ranking (requires specific params to match cache key)
  api.get('/api/ranking', { params: { limit: 100 } }).catch(() => {})
}
warmUp()

import { useTheme }       from './hooks/useTheme'

const App: React.FC = () => {
  const setUsuario = useAuthStore(s => s.setUsuario)
  useTheme() // Inicializa el tema global desde localStorage

  useEffect(() => {
    const syncUsuario = async (sessionUser: any | null) => {
      if (!sessionUser) {
        setUsuario(null)
        return
      }

      try {
        let backendUser = null;
        let attempts = 0;
        while (attempts < 3) {
          try {
            const { data } = await api.get('/api/usuarios/me')
            backendUser = data;
            break;
          } catch (e: any) {
            const isNetworkOrServerError = !e.response || e.response.status >= 500;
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

        // Warm up user-specific data
        const userUrls = [
          `/api/biblioteca/${backendUser.id}`,
          `/api/biblioteca/${backendUser.id}/stats`,
          `/api/biblioteca/${backendUser.id}/columnas`,
          `/api/usuarios/${backendUser.username}`
        ]
        userUrls.forEach(url => api.get(url).catch(() => {}))

      } catch (err) {
        console.error('Error syncing user profile:', err)
        // Fallback robusto para evitar que RequireProfile mande al usuario a /perfil/editar por error de conexión
        const currentState = useAuthStore.getState().usuario;
        if (sessionUser?.user_metadata) {
          const fbName = sessionUser.user_metadata.nombre || sessionUser.user_metadata.full_name || null
          // Proporcionar un username temporal para que RequireProfile no nos secuestre por error de red
          const fallbackUsername = sessionUser.user_metadata.username || sessionUser.email?.split('@')[0] || `user_${sessionUser.id.substring(0,6)}`;
          setUsuario({
            ...sessionUser,
            username: currentState?.username || fallbackUsername,
            nombreDisplay: currentState?.nombreDisplay || fbName || 'Usuario',
            avatarUrl: currentState?.avatarUrl || sessionUser.user_metadata.avatar || null
          })
        } else {
          setUsuario(currentState || sessionUser)
        }
      }
    }

    // Sincronizar sesión de Supabase con el store global
    supabase.auth.getSession()
      .then(({ data }) => {
        syncUsuario(data.session?.user ?? null)
      })
      .catch((err) => {
        console.error('Failed to get Supabase session on startup:', err)
        syncUsuario(null)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => syncUsuario(session?.user ?? null)
    )
    return () => subscription.unsubscribe()
  }, [setUsuario])

  return (
    <>
      <CookieConsent />
      <Toaster />
      <AppRouter />
    </>
  )
}

export default App
