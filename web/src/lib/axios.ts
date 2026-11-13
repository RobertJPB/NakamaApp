import axios from 'axios'
import { Capacitor } from '@capacitor/core'
import { supabase } from './supabase'
import { toast } from 'react-hot-toast'
import { useAuthStore } from '../store/authStore'

const isNative = Capacitor.isNativePlatform()
const defaultApiUrl = 'https://nakamaapp.onrender.com'
const envApiUrl = import.meta.env.VITE_API_URL

export const api = axios.create({
  baseURL: envApiUrl || (isNative ? defaultApiUrl : ''),
  timeout: 60000, // 60 second timeout para permitir cold starts en Render
})

if (typeof window !== 'undefined' && (import.meta.env.DEV || import.meta.env.MODE === 'test')) {
  // Exponer la instancia para tests de integración sin cast inseguro
  const win = window as Window & { __nakamaApi?: typeof api }
  win.__nakamaApi = api
}



// ─── Token cache ────────────────────────────────────────────────────────────
let cachedToken: string | null = null
let tokenExpiresAt: number = 0

// Margen de seguridad (60s) para evitar enviar tokens a punto de expirar
const CLOCK_SKEW_BUFFER_MS = 60 * 1000

async function getToken(): Promise<string | null> {
  if (cachedToken && Date.now() < tokenExpiresAt) return cachedToken

  const { data } = await supabase.auth.getSession()
  const session = data.session

  if (!session?.access_token) {
    cachedToken = null
    tokenExpiresAt = 0
    return null
  }

  cachedToken = session.access_token
  // Respetar expires_at real de Supabase (en segundos) con margen de seguridad
  if (session.expires_at) {
    tokenExpiresAt = session.expires_at * 1000 - CLOCK_SKEW_BUFFER_MS
  } else {
    tokenExpiresAt = Date.now() + 5 * 60 * 1000
  }

  return cachedToken
}

// Escuchar cambios de sesión para limpiar o actualizar el token
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT' || !session?.access_token) {
    cachedToken = null
    tokenExpiresAt = 0
  } else {
    cachedToken = session.access_token
    tokenExpiresAt = session.expires_at
      ? session.expires_at * 1000 - CLOCK_SKEW_BUFFER_MS
      : Date.now() + 5 * 60 * 1000
  }
})

// Inyectar token de Supabase en cada request
api.interceptors.request.use(async (config) => {
  const token = await getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`

  return config
})

// La portada "original" de Kitsu pesa ~300 KB; la "large" (550px de ancho, siempre .jpg)
// pesa ~70 KB y basta para cualquier tarjeta. Se cambia en todas las respuestas.
const POSTER_ORIGINAL = /(media\.kitsu\.(?:app|io)\/anime\/poster_images\/\d+)\/original\.[a-z]+/i
const aligerarPortadas = (valor: unknown, profundidad = 0): unknown => {
  if (profundidad > 8 || valor === null) return valor
  if (typeof valor === 'string') {
    return POSTER_ORIGINAL.test(valor) ? valor.replace(POSTER_ORIGINAL, '$1/large.jpg') : valor
  }
  if (Array.isArray(valor)) {
    for (let i = 0; i < valor.length; i++) valor[i] = aligerarPortadas(valor[i], profundidad + 1)
    return valor
  }
  if (typeof valor === 'object') {
    const obj = valor as Record<string, unknown>
    for (const k of Object.keys(obj)) obj[k] = aligerarPortadas(obj[k], profundidad + 1)
  }
  return valor
}

api.interceptors.response.use(
  (res) => {
    res.data = aligerarPortadas(res.data)

    // ─── Verificación global de logros desbloqueados ───
    if (res.data && res.data.logrosDesbloqueados && Array.isArray(res.data.logrosDesbloqueados)) {
      res.data.logrosDesbloqueados.forEach((logro: { titulo: string, icono?: string }) => {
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
    if (
      err.response?.status === 403 &&
      err.response?.data?.error === 'TERMINOS_PENDIENTES'
    ) {
      const state = useAuthStore.getState()
      if (state.usuario) {
        state.setUsuario({
          ...state.usuario,
          necesitaReaceptarTerminos: true,
        })
      }
    }
    return Promise.reject(err)
  }
)


