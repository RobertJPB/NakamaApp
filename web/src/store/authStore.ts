import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { UsuarioPerfil } from '@nakama/shared'
import { queryClient } from '../lib/queryClient'

export interface UsuarioAutenticado extends UsuarioPerfil {
  email?: string
  rol?: 'USER' | 'MOD' | 'ADMIN'
  plan?: string
  necesitaReaceptarTerminos?: boolean
}

interface AuthState {
  usuario:    UsuarioAutenticado | null
  cargando:   boolean
  /** Hay sesión iniciada pero la API no ha devuelto la cuenta (caída, error 500, perfil sin crear) */
  errorCuenta: boolean
  setUsuario: (usuario: UsuarioAutenticado | null) => void
  setErrorCuenta: (error: boolean) => void
  signOut:    () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  usuario:  null,
  cargando: true,
  errorCuenta: false,

  setUsuario: (usuario) => set({ usuario, cargando: false, ...(usuario ? { errorCuenta: false } : {}) }),
  setErrorCuenta: (errorCuenta) => set({ errorCuenta }),

  signOut: async () => {
    await supabase.auth.signOut()
    set({ usuario: null, errorCuenta: false })
    
    // Limpiar caché de React Query
    queryClient.clear()
  },
}))
