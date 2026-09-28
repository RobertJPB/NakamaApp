import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuth } from './useAuth'
import { supabase } from '../lib/supabase'

export function useSocket() {
  const { usuario, estaAutenticado } = useAuth()
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    let mounted = true

    const connectSocket = async () => {
      if (estaAutenticado && usuario?.id) {
        // Obtenemos el token actualizado de la sesión
        const { data: { session } } = await supabase.auth.getSession()
        if (!mounted || !session) return

        const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'
        
        socketRef.current = io(SOCKET_URL, {
          withCredentials: true,
          auth: {
            token: session.access_token
          }
        })

        // Ya no es necesario emitir 'join_user_room' (el backend lo hace seguro con el JWT)
      }
    }

    connectSocket()

    return () => {
      mounted = false
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [estaAutenticado, usuario?.id])

  return socketRef.current
}
