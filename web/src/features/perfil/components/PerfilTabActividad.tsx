import React from 'react'
import { useQueryClient, useMutation } from '@tanstack/react-query'
import { PublicacionCard } from '../../comunidad/components/PublicacionCard'
import { useActividadPerfil } from '../queries'
import { perfilApi } from '../api'
import styles from '../pages/PerfilPage.module.css'
import type { FeedItemDTO } from '@nakama/shared'

interface Props {
  usernameLimpio: string
}

export const PerfilTabActividad: React.FC<Props> = ({ usernameLimpio }) => {
  const queryClient = useQueryClient()

  const { data: actividadFeed = [], isLoading } = useActividadPerfil(usernameLimpio)

  const toggleLikeMutation = useMutation({
    mutationFn: async ({ id, tipo }: { id: string, tipo: 'resena' | 'publicacion' }) => {
      const res = await perfilApi.toggleLike(tipo, id)
      return { id, accion: res.accion }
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
    onError: () => {}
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
        actividadFeed.map((entrada: FeedItemDTO) => (
          <PublicacionCard 
            key={`${entrada.tipo}-${entrada.id}`} 
            publicacion={{
              id: entrada.id,
              tipo: entrada.tipo,
              contenido: entrada.contenido,
              creadoEn: entrada.creadoEn,
              totalLikes: entrada.totalLikes || 0,
              totalComentarios: entrada.totalComentarios || 0,
              hasLiked: entrada.hasLiked || false,
              usuario: entrada.usuario,
              resena: entrada.resena
            }}
            onVotar={(id) => handleToggleLike(id, entrada.tipo as 'resena' | 'publicacion')}
          />
        ))
      )}
    </div>
  )
}
