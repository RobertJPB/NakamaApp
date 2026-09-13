import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuth } from './useAuth'

export function useSocket() {
  const { usuario, estaAutenticado } = useAuth()
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (estaAutenticado && usuario?.id) {
      // Connect to the API server
      const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'
      
      socketRef.current = io(SOCKET_URL, {
        withCredentials: true,
      })

      socketRef.current.on('connect', () => {
        // Join the user's personal room
        socketRef.current?.emit('join_user_room', usuario.id)
      })

      return () => {
        if (socketRef.current) {
          socketRef.current.disconnect()
          socketRef.current = null
        }
      }
    }
  }, [estaAutenticado, usuario?.id])

  return socketRef.current
}
