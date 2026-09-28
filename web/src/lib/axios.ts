import axios from 'axios'
import { supabase } from './supabase'
import { toast } from 'react-hot-toast'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 60000, // 60 second timeout para permitir cold starts en Render
})

// ─── Deduplicación de peticiones en vuelo (para el prefetch) ──────────────
const originalGet = api.get.bind(api)
const inFlightGet = new Map<string, Promise<any>>()

api.get = (url: string, config?: any) => {
  // If there's an abort signal, don't deduplicate, to avoid StrictMode race conditions
  if (config?.signal) {
    return originalGet(url, config)
  }

  const key = url + JSON.stringify(config?.params ?? {})
  if (inFlightGet.has(key)) {
    return inFlightGet.get(key)!
  }
  const promise = originalGet(url, config).finally(() => {
    inFlightGet.delete(key)
  })
  inFlightGet.set(key, promise)
  return promise
}

// ─── Token cache ────────────────────────────────────────────────────────────
let cachedToken: string | null = null
let tokenExpiresAt: number = 0

async function getToken(): Promise<string | null> {
  if (cachedToken && Date.now() < tokenExpiresAt) return cachedToken
  const { data } = await supabase.auth.getSession()
  cachedToken = data.session?.access_token ?? null
  // Supabase tokens expire in ~3600s; cache for 55 minutes to be safe
  tokenExpiresAt = Date.now() + 55 * 60 * 1000
  return cachedToken
}

// Escuchar cambios de sesión para limpiar el token
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') {
    cachedToken = null
    tokenExpiresAt = 0
  } else if (session?.access_token) {
    cachedToken = session.access_token
    tokenExpiresAt = Date.now() + 55 * 60 * 1000
  }
})

// Inyectar token de Supabase en cada request
api.interceptors.request.use(async (config) => {
  const token = await getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`

  return config
})

api.interceptors.response.use(
  (res) => {
    // ─── Verificación global de logros desbloqueados ───
    if (res.data && res.data.logrosDesbloqueados && Array.isArray(res.data.logrosDesbloqueados)) {
      res.data.logrosDesbloqueados.forEach((logro: any) => {
        toast(`Logro obtenido!\n${logro.titulo}`, {
          duration: 5000, 
          position: 'top-right',
          icon: logro.icono || '🏆',
          style: {
            background: '#212121',
            color: '#fff',
            border: '2px solid #555',
            borderTopColor: '#aaa',
            borderLeftColor: '#aaa',
            borderBottomColor: '#111',
            borderRightColor: '#111',
            boxShadow: '4px 4px 0 rgba(0,0,0,0.5)',
            fontFamily: 'monospace',
            minWidth: '280px'
          }
        });
      });
    }

    return res
  },
  (err) => {
    if (err.response?.status === 401) {
      cachedToken = null // invalidate local token cache, but don't force sign out
    }
    if (err.code === 'ECONNABORTED' || !err.response) {
      console.warn('[API] No se pudo conectar con la API:', err.message)
    }
    return Promise.reject(err)
  }
)

// Helper to get cached response (desactivado a favor de React Query)
export function getCached(url: string, params?: any): any | null {
  return null
}
