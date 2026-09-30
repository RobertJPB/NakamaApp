import React, { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/axios'
import { useAuth } from './useAuth'
import { useSocket } from './useSocket'

export function useNotificaciones() {
  const { estaAutenticado } = useAuth()
  const queryClient = useQueryClient()
  const socket = useSocket()

  const { data: notificaciones = [], isLoading, refetch } = useQuery({
    queryKey: ['notificaciones'],
    queryFn: async () => {
      const res = await api.get('/api/notificaciones')
      return res.data
    },
    enabled: !!estaAutenticado,
    refetchOnWindowFocus: true
  })

  useEffect(() => {
    if (!socket || !estaAutenticado) return

    const handleNuevaNotificacion = (noti: Record<string, unknown>) => {
      queryClient.setQueryData(['notificaciones'], (old: Record<string, unknown>[] | undefined) => {
        if (!old) return [noti]
        return [noti, ...old]
      })
    }
    
    const handleNuevoLogro = (logro: { nombre: string, descripcion?: string, imagenUrl?: string, icono?: string }) => {
      import('react-hot-toast').then(({ toast }) => {
        import('../components/ui/LogroUnlockToast').then(({ LogroUnlockToast }) => {
          toast.custom(
            (t) => React.createElement(LogroUnlockToast, {
              nombre: logro.nombre,
              descripcion: logro.descripcion as string,
              imagenUrl: logro.imagenUrl,
              icono: logro.icono,
              onDone: () => toast.dismiss(t.id)
            }),
            { duration: 6000, position: 'bottom-right' }
          )
        })
      });
    }

    socket.on('nueva_notificacion', handleNuevaNotificacion)
    socket.on('nuevo_logro', handleNuevoLogro)

    return () => {
      socket.off('nueva_notificacion', handleNuevaNotificacion)
      socket.off('nuevo_logro', handleNuevoLogro)
    }
  }, [socket, estaAutenticado, queryClient])

  const marcarComoLeidaMutation = useMutation({
    mutationFn: async (id: string) => api.put(`/api/notificaciones/${id}/leer`),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notificaciones'] })
      queryClient.setQueryData(['notificaciones'], (old: { id: string, leida?: boolean }[] | undefined) => 
        old?.map((n) => n.id === id ? { ...n, leida: true } : n) ?? []
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notificaciones'] })
  })

  const marcarTodasComoLeidasMutation = useMutation({
    mutationFn: async () => api.put('/api/notificaciones/leer-todo'),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['notificaciones'] })
      queryClient.setQueryData(['notificaciones'], (old: { id?: string, leida?: boolean }[] | undefined) => 
        old?.map((n) => ({ ...n, leida: true })) ?? []
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notificaciones'] })
  })

  const noLeidas = notificaciones.filter((n: { leida?: boolean }) => !n.leida).length

  return {
    notificaciones,
    noLeidas,
    loading: isLoading,
    marcarComoLeida: (id: string) => marcarComoLeidaMutation.mutate(id),
    marcarTodasComoLeidas: () => marcarTodasComoLeidasMutation.mutate(),
    fetchNotificaciones: refetch
  }
}
