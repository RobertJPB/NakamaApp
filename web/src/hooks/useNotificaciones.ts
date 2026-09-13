import { useState, useEffect } from 'react'
import { api } from '../lib/axios'
import { useAuth } from './useAuth'
import { useSocket } from './useSocket'

export function useNotificaciones() {
  const { estaAutenticado } = useAuth()
  const [notificaciones, setNotificaciones] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const fetchNotificaciones = async () => {
    if (!estaAutenticado) return
    try {
      const res = await api.get('/api/notificaciones')
      setNotificaciones(res.data)
    } catch (err) {
      console.error('Error fetching notificaciones', err)
    }
  }

  const socket = useSocket()

  useEffect(() => {
    if (estaAutenticado) {
      fetchNotificaciones()
    }
  }, [estaAutenticado])

  useEffect(() => {
    if (!socket) return

    const handleNuevaNotificacion = (noti: any) => {
      setNotificaciones(prev => [noti, ...prev])
    }
    
    const handleNuevoLogro = (logro: any) => {
      import('react-hot-toast').then(({ toast }) => {
        toast(`¡Logro desbloqueado!\n${logro.nombre}`, {
          duration: 5000,
          position: 'top-right',
          icon: logro.icono || '🏆',
          style: {
            background: '#212121',
            color: '#fff',
            border: '2px solid #eab308',
            boxShadow: '4px 4px 0 rgba(0,0,0,0.5)',
            fontFamily: 'monospace',
            minWidth: '280px'
          }
        });
      });
    }

    socket.on('nueva_notificacion', handleNuevaNotificacion)
    socket.on('nuevo_logro', handleNuevoLogro)

    return () => {
      socket.off('nueva_notificacion', handleNuevaNotificacion)
      socket.off('nuevo_logro', handleNuevoLogro)
    }
  }, [socket])

  const marcarComoLeida = async (id: string) => {
    try {
      await api.put(`/api/notificaciones/${id}/leer`)
      setNotificaciones(prev => 
        prev.map(n => n.id === id ? { ...n, leida: true } : n)
      )
    } catch (err) {
      console.error(err)
    }
  }

  const marcarTodasComoLeidas = async () => {
    try {
      await api.put('/api/notificaciones/leer-todo')
      setNotificaciones(prev => 
        prev.map(n => ({ ...n, leida: true }))
      )
    } catch (err) {
      console.error(err)
    }
  }

  const noLeidas = notificaciones.filter(n => !n.leida).length

  return {
    notificaciones,
    noLeidas,
    loading,
    marcarComoLeida,
    marcarTodasComoLeidas,
    fetchNotificaciones
  }
}
