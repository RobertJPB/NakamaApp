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

  // Esta función se puede mantener como prop de OnVotar si el componente interno maneja el like
  // o podemos mutar la caché. Asumiremos que el PublicacionCard maneja su propio estado 
  // optimista para likes, o mutamos aquí.
  const handleToggleLike = async (id: string, tipo: 'resena'|'publicacion') => {
    try {
      const res = await api.post(`/api/feed/${tipo}/${id}/like`)
      if (res.data.accion) {
        queryClient.setQueryData(['actividad', usernameLimpio], (old: any) => {
          if (!old) return old
          return old.map((a: any) => 
            a.id === id 
              ? { ...a, hasLiked: res.data.accion === 'liked', totalLikes: res.data.accion === 'liked' ? a.totalLikes + 1 : a.totalLikes - 1 }
              : a
          )
        })
      }
    } catch (e) {
      console.error(e)
    }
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
        actividadFeed.map((entrada: any) => (
          <PublicacionCard 
            key={`${entrada.tipo}-${entrada.id}`} 
            publicacion={{
              ...entrada,
              usuario: {
                id: entrada.actorId,
                username: entrada.actorUsername,
                nombreDisplay: entrada.actorNombre,
                avatarUrl: entrada.actorAvatar,
                marcoUrl: entrada.actorMarco,
              },
              resena: entrada.tipo === 'resena' ? {
                anime: {
                  titulo: entrada.animeTitulo,
                  externalId: entrada.externalId,
                  imagenUrl: entrada.animeImagen,
                },
                calificacion: entrada.calificacion,
              } : null
            }}
            onComentado={() => {}}
            onVotar={(id) => handleToggleLike(id, entrada.tipo)}
          />
        ))
      )}
    </div>
  )
}
