import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Search, X } from 'lucide-react'
import { useAuth } from '../../../hooks/useAuth'
import { perfilApi } from '../api'
import styles from './FollowListModal.module.css'

interface FollowListModalProps {
  isOpen: boolean
  onClose: () => void
  usuarioId: string
  tipo: 'seguidores' | 'siguiendo' | 'sugeridos'
  titulo: string
}

export const FollowListModal: React.FC<FollowListModalProps> = ({ isOpen, onClose, usuarioId, tipo, titulo }) => {
  const [busqueda, setBusqueda] = useState('')
  const { estaAutenticado, usuario: currentUser } = useAuth()
  const [localSiguiendo, setLocalSiguiendo] = useState<Record<string, boolean>>({})

  // 1. Fetch de la lista de usuarios (seguidores, siguiendo o sugeridos)
  const { data: usuarios = [], isLoading: cargandoUsuarios } = useQuery({
    queryKey: ['follow-list', usuarioId, tipo],
    queryFn: async () => {
      if (tipo === 'sugeridos') {
        const { api: axiosApi } = await import('../../../lib/axios')
        const { data } = await axiosApi.get('/api/usuarios/sugeridos?all=true')
        return data.usuarios || []
      }
      return tipo === 'seguidores' ? (await perfilApi.getSeguidores(usuarioId)).usuarios : (await perfilApi.getSiguiendo(usuarioId)).usuarios
    },
    enabled: isOpen
  })

  // 2. Fetch de a quiénes sigue el currentUser para saber si mostrar "Seguir" o "Siguiendo"
  // Solo se necesita si estamos autenticados y no es la lista de "a quién sigo yo mismo" (en cuyo caso todos son true)
  const isMyOwnFollowingList = tipo === 'siguiendo' && usuarioId === currentUser?.id
  const { data: remoteFollowingMap = {} } = useQuery({
    queryKey: ['my-following-map', currentUser?.id],
    queryFn: async () => {
      if (!currentUser?.id) return {}
      const data = await perfilApi.getSiguiendo(currentUser.id)
      const map: Record<string, boolean> = {}
      data.usuarios.forEach((u: { id: string }) => { map[u.id] = true })
      return map
    },
    enabled: isOpen && estaAutenticado && !isMyOwnFollowingList
  })

  // Combinamos el estado remoto con las modificaciones locales (optimistas)
  const isFollowing = (id: string) => {
    if (localSiguiendo[id] !== undefined) return localSiguiendo[id]
    if (isMyOwnFollowingList) return true
    return !!remoteFollowingMap[id]
  }

  const usuariosFiltrados = usuarios.filter((u: { username: string, nombreDisplay?: string }) => 
    u.username.toLowerCase().includes(busqueda.toLowerCase()) || 
    (u.nombreDisplay && u.nombreDisplay.toLowerCase().includes(busqueda.toLowerCase()))
  )

  const followMutation = useMutation({
    mutationFn: async (targetId: string) => {
      await perfilApi.seguirUsuario(targetId)
    },
    onError: (_err, targetId) => {
      // Revert optimistic update
      setLocalSiguiendo(prev => ({ ...prev, [targetId]: !prev[targetId] }))
    }
  })

  const handleFollow = (targetId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!estaAutenticado) return
    
    // Optimistic UI update
    const currentlyFollowing = isFollowing(targetId)
    setLocalSiguiendo(prev => ({ ...prev, [targetId]: !currentlyFollowing }))

    followMutation.mutate(targetId)
  }

  if (!isOpen) return null

  return (
    <div role="button" tabIndex={0} className={styles.overlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={onClose}>
      <div role="button" tabIndex={0} className={styles.modal} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.titulo}>{titulo}</h2>
          <button className={styles.btnClose} onClick={onClose}><X size={20} /></button>
        </div>

        <div className={styles.searchContainer}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Buscar usuario..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        
        <div className={styles.lista}>
          {cargandoUsuarios ? (
            <div className={styles.cargando}>Cargando...</div>
          ) : usuariosFiltrados.length === 0 ? (
            <div className={styles.vacio}>
              {usuarios.length === 0 ? "Aún no hay usuarios." : "No se encontraron usuarios."}
            </div>
          ) : (
            usuariosFiltrados.map((user: { id: string, username: string, avatarUrl?: string, nombreDisplay?: string, bio?: string }) => {
              const following = isFollowing(user.id)
              return (
                <div key={user.id} className={styles.userRow}>
                  <Link to={`/perfil/${user.username}`} className={styles.avatarWrap} onClick={onClose}>
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.username} className={styles.avatarImg} />
                    ) : (
                      <div className={styles.avatarFallback}>{user.username[0].toUpperCase()}</div>
                    )}
                  </Link>
                  <div className={styles.userInfo}>
                    <Link to={`/perfil/${user.username}`} className={styles.userName} onClick={onClose}>
                      {user.nombreDisplay || user.username}
                    </Link>
                    <span className={styles.userHandle}>@{user.username}</span>
                    {user.bio && <span className={styles.userBio}>{user.bio}</span>}
                  </div>
                  {currentUser?.id !== user.id && (
                    <button 
                      className={`${styles.followBtn} ${following ? styles.following : ''}`}
                      onClick={(e) => handleFollow(user.id, e)}
                    >
                      {following ? 'Siguiendo' : 'Seguir'}
                    </button>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
