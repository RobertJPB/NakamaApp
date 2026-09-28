import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import { UsuarioPerfil } from '@nakama/shared'

export interface UsuarioAutenticado extends UsuarioPerfil {
  email?: string
  rol?: string
  plan?: string
  [key: string]: any // Permite campos extras dinámicos mientras se formalizan
}

interface AuthState {
  usuario:    UsuarioAutenticado | null
  cargando:   boolean
  setUsuario: (usuario: UsuarioAutenticado | null) => void
  signOut:    () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  usuario:  null,
  cargando: true,

  setUsuario: (usuario) => set({ usuario, cargando: false }),

  signOut: async () => {
    await supabase.auth.signOut()
    set({ usuario: null })
    
    // Limpiar caché de React Query
    import('../main').then((m) => {
      m.queryClient.clear()
    }).catch(console.error)
  },
}))
