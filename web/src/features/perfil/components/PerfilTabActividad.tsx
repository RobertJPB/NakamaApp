import React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import { PublicacionCard } from '../../comunidad/components/PublicacionCard'
import styles from '../pages/PerfilPage.module.css'

interface Props {
  usernameLimpio: string
}

export const PerfilTabActividad: React.FC<Props> = ({ usernameLimpio }) => {
  const queryClient = useQueryClient()

  const { data: actividadFeed = [], isLoading } = useQuery({
    queryKey: ['actividad', usernameLimpio],
    queryFn: async () => {
      const res = await api.get(`/api/usuarios/${usernameLimpio}/actividad`)
      return res.data ?? []
    },
    enabled: !!usernameLimpio
  })

  const toggleLikeMutation = useMutation({
    mutationFn: async ({ id, tipo }: { id: string, tipo: 'resena' | 'publicacion' }) => {
      const res = await api.post(`/api/feed/${tipo}/${id}/like`)
      return { id, accion: res.data.accion }
    },
    onSuccess: (data) => {
      if (data.accion) {
        queryClient.setQueryData(['actividad', usernameLimpio], (old: { id: string, hasLiked?: boolean, totalLikes: number }[] | undefined) => {
          if (!old) return old
          return old.map((a: { id: string, hasLiked?: boolean, totalLikes: number }) => 
            a.id === data.id 
              ? { ...a, hasLiked: data.accion === 'liked', totalLikes: data.accion === 'liked' ? a.totalLikes + 1 : a.totalLikes - 1 }
              : a
          )
        })
      }
    },
    onError: (e) => console.error(e)
  })

  const handleToggleLike = (id: string, tipo: 'resena'|'publicacion') => {
    toggleLikeMutation.mutate({ id, tipo })
  }

  return (
    <div className={styles.feedActividad} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      {isLoading ? (
        Array.from({ length: 3 }).map((_, i) => (
          <div key={i} style={{ height: 120, background: 'var(--color-surface-2)', borderRadius: 12, animation: 'pulse 1.5s infinite' }} />
        ))
      ) : actividadFeed.length === 0 ? (
        <div className={styles.vacioWrap}>
          <p className={styles.vacio}>Aún no hay actividad reciente.</p>
        </div>
      ) : (
        actividadFeed.map((entrada: { id: string, tipo: 'resena' | 'publicacion', actorId: string, actorUsername: string, actorNombre?: string, actorAvatar?: string, actorMarco?: string, animeTitulo?: string, externalId?: string, animeImagen?: string, calificacion?: number }) => (
          <PublicacionCard 
            key={`${entrada.tipo}-${entrada.id}`} 
            publicacion={({
              ...entrada,
              usuario: {
                id: entrada.actorId,
                username: entrada.actorUsername,
                nombreDisplay: entrada.actorNombre,
                avatarUrl: entrada.actorAvatar,
                marcoUrl: entrada.actorMarco,
              } as any,
              resena: (entrada.tipo === 'resena' ? {
                anime: {
                  titulo: entrada.animeTitulo,
                  externalId: entrada.externalId,
                  imagenUrl: entrada.animeImagen,
                },
                calificacion: entrada.calificacion,
              } : undefined) as any
            } as any)}
            onVotar={(id) => handleToggleLike(id, entrada.tipo)}
          />
        ))
      )}
    </div>
  )
}
