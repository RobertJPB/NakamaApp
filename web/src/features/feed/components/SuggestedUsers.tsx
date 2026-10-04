import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useAuth } from '../../../hooks/useAuth'
import { feedApi } from '../api'
import { perfilApi } from '../../perfil/api'
import { FollowListModal } from '../../perfil/components/FollowListModal'
import styles from './SuggestedUsers.module.css'

interface SuggestedUsersProps {
  forceLoading?: boolean
}

export const SuggestedUsers: React.FC<SuggestedUsersProps> = ({ forceLoading }) => {
  const { estaAutenticado, usuario } = useAuth()
  
  const [modalAbierto, setModalAbierto] = useState(false)
  const [siguiendo, setSiguiendo] = useState<Record<string, boolean>>({})

  const { data: sugeridos = [], isLoading } = useQuery({
    queryKey: ['usuarios-sugeridos', estaAutenticado],
    queryFn: async () => {
      const data = await feedApi.getSugeridosLista()
      let users = Array.isArray(data) ? data : []
      // Petición del usuario: ocultar a olasbb de las sugerencias
      users = users.filter((u: { username?: string, nombreDisplay?: string }) => {
        const username = u.username?.toLowerCase() || ''
        const nombreDisplay = u.nombreDisplay?.toLowerCase() || ''
        return !username.includes('olasbb') && !nombreDisplay.includes('olasbb')
      })
      return users
    },
    staleTime: 5 * 60 * 1000
  })

  const followMutation = useMutation({
    mutationFn: async (userId: string) => {
      await perfilApi.seguirUsuario(userId)
    },
    onError: (_, userId) => {
      // Revert optimistic update
      setSiguiendo(prev => ({ ...prev, [userId]: !prev[userId] }))
    }
  })

  const handleFollow = (userId: string) => {
    if (!estaAutenticado) return
    
    // Optistic UI update
    setSiguiendo(prev => ({ ...prev, [userId]: !prev[userId] }))
    followMutation.mutate(userId)
  }

  if (isLoading || forceLoading) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <div style={{ height: 20, width: 120, background: 'var(--color-surface-2)', borderRadius: 4, animation: 'pulse 1.5s ease-in-out infinite' }} />
        </div>
        <div className={styles.list}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={styles.userRow}>
              <div className={styles.avatarContainer} style={{ background: 'var(--color-surface-2)', animation: 'pulse 1.5s ease-in-out infinite' }} />
              <div className={styles.userInfo}>
                <div style={{ height: 16, width: 80, background: 'var(--color-surface-2)', borderRadius: 4, marginBottom: 4, animation: 'pulse 1.5s ease-in-out infinite' }} />
                <div style={{ height: 12, width: 120, background: 'var(--color-surface-2)', borderRadius: 4, animation: 'pulse 1.5s ease-in-out infinite' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (sugeridos.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <span className={styles.title}>Sugerencias para ti</span>
        </div>
        <div className={styles.list} style={{ padding: '16px 0', textAlign: 'center', color: 'var(--color-texto-muted)', fontSize: '13px' }}>
          No hay más usuarios por descubrir.
        </div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.title}>Sugerencias para ti</span>
        <button className={styles.seeAll} onClick={() => setModalAbierto(true)}>Ver todos</button>
      </div>

      <div className={styles.list}>
        {sugeridos.slice(0, 4).map((user: { id: string, username: string, avatarUrl?: string, nombreDisplay?: string }) => {
          const isFollowing = siguiendo[user.id]
          
          return (
            <div key={user.id} className={styles.userRow}>
              <Link to={`/perfil/${user.username}`} className={styles.avatarContainer}>
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.username} className={styles.avatarImg} />
                ) : (
                  <span>{user.username[0].toUpperCase()}</span>
                )}
              </Link>
              
              <div className={styles.userInfo}>
                <Link to={`/perfil/${user.username}`} className={styles.userName}>
                  {user.nombreDisplay || user.username}
                </Link>
              </div>

              {estaAutenticado && (
                <button 
                  className={`${styles.btnFollow} ${isFollowing ? styles.btnFollowed : ''}`}
                  onClick={() => handleFollow(user.id)}
                >
                  {isFollowing ? 'Siguiendo' : 'Seguir'}
                </button>
              )}
            </div>
          )
        })}
      </div>

      <FollowListModal
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        usuarioId={usuario?.id || ''}
        tipo="sugeridos"
        titulo="Sugerencias para ti"
      />
    </div>
  )
}
