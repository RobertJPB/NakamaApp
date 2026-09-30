import React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../../../lib/axios'
import { ResenaCard } from '../../anime/components/ResenaCard'
import styles from '../pages/PerfilPage.module.css'

interface Props {
  perfilId: string
  esMiPerfil: boolean
}

export const PerfilTabResenas: React.FC<Props> = ({ perfilId, esMiPerfil }) => {
  const queryClient = useQueryClient()

  const { data: resenas = [], isLoading } = useQuery({
    queryKey: ['resenas-usuario', perfilId],
    queryFn: async () => {
      const res = await api.get(`/api/resenas/usuario/${perfilId}`)
      return res.data.resenas ?? []
    },
    enabled: !!perfilId
  })

  // Mutación para actualización optimista cuando se borra
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/resenas/${id}`)
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['resenas-usuario', perfilId] })
      const previousResenas = queryClient.getQueryData(['resenas-usuario', perfilId])
      queryClient.setQueryData(['resenas-usuario', perfilId], (old: { id: string }[] | undefined) => 
        old ? old.filter((x: { id: string }) => x.id !== id) : []
      )
      return { previousResenas }
    },
    onError: (err, id, context) => {
      if (context?.previousResenas) {
        queryClient.setQueryData(['resenas-usuario', perfilId], context.previousResenas)
      }
    }
  })

  return (
    <div className={styles.resenasWrap}>
      {isLoading ? (
        // Skeleton mientras cargan las reseñas
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{
              background: 'var(--color-surface-2)',
              borderRadius: 12,
              height: 120,
              animation: 'pulse 1.5s ease-in-out infinite',
              animationDelay: `${i * 0.15}s`
            }} />
          ))}
        </div>
      ) : resenas.length === 0 ? (
        <div className={styles.vacioWrap}>
          <p className={styles.vacio}>Este usuario no ha escrito reseñas aún.</p>
          {esMiPerfil && (
            <Link to="/descubrir" className={`${styles.btnAction} ${styles.btnActionOutlined}`} style={{ textDecoration: 'none' }}>
              Crear una reseña
            </Link>
          )}
        </div>
      ) : (
        resenas.map((r: { id: string }) => (
          <ResenaCard
            key={r.id}
            resena={r as any}
            onDeleted={(id: string) => deleteMutation.mutate(id)}
          />
        ))
      )}
    </div>
  )
}
