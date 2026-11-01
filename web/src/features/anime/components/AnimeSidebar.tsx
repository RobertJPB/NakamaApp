import React, { useState } from 'react'
import { Eye, Heart, Clock, Star, Users, Edit3 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { BotonLista } from './BotonLista'
import { DondeVerPanel } from './DondeVerPanel'
import styles from '../pages/AnimePage.module.css'

import type { AnimeDetalle, EntradaBiblioteca } from '@nakama/shared'

export interface AnimeDetalleConStreaming extends AnimeDetalle {
  streamingLinks?: { url: string; platform: string; nombre: string; tipo: 'sub' | 'dub' | 'gratis' | 'premium'; iconUrl?: string }[] | null
}

interface AnimeSidebarProps {
  anime: AnimeDetalleConStreaming
  statsLocales: { viendo: number, porVer: number, favoritos: number }
  setStatsLocales: React.Dispatch<React.SetStateAction<{ viendo: number, porVer: number, favoritos: number }>>
  isFavoritoLocal: boolean
  setIsFavoritoLocal: React.Dispatch<React.SetStateAction<boolean>>
  lista: EntradaBiblioteca[]
  toggleFavorito: (id: string) => Promise<boolean>
  estaAutenticado: boolean
  promedioVisual: string
  showReviewForm: boolean
  setShowReviewForm: React.Dispatch<React.SetStateAction<boolean>>
}

export const AnimeSidebar: React.FC<AnimeSidebarProps> = ({
  anime,
  statsLocales,
  setStatsLocales,
  isFavoritoLocal,
  setIsFavoritoLocal,
  lista,
  toggleFavorito,
  estaAutenticado,
  promedioVisual,
  showReviewForm,
  setShowReviewForm
}) => {
  const navigate = useNavigate()
  const [loadingFav, setLoadingFav] = useState(false)
  const [favError, setFavError] = useState('')

  return (
    <aside className={styles.leftCol}>
      <div className={styles.posterWrapper}>
        <img src={anime.imagenUrl} alt={anime.titulo} className={styles.poster} />
      </div>
      
      <div className={styles.statsPanel}>
        <div className={styles.statItem} title="Nota general">
          <span className={styles.statIconTextStar} style={{ color: '#f1c40f' }}>★</span>
          <span style={{ color: '#ffffff', fontWeight: 800 }}>{promedioVisual}</span>
        </div>
        <div className={styles.statItem} title="Viendo">
          <Eye size={16} color="#27ae60" />
          <span>{statsLocales.viendo}</span>
        </div>
        <div className={styles.statItem} title="Por Ver">
          <Clock size={16} className={styles.statIcon} />
          <span>{statsLocales.porVer}</span>
        </div>
        <div className={styles.statItem} title="Gustan">
          <Heart size={16} color="#ff4757" />
          <span>{statsLocales.favoritos}</span>
        </div>
      </div>

      <div className={styles.leftActions}>
        <BotonLista animeId={anime.externalId} onListaChange={(estado, agregado) => {
          if (estado !== undefined && agregado !== undefined) {
            const estadoLower = estado.toLowerCase();
            if (estadoLower.includes('viendo') || estadoLower.includes('watching')) {
              setStatsLocales(prev => ({ ...prev, viendo: Math.max(0, prev.viendo + (agregado ? 1 : -1)) }));
            }
            if (estadoLower.includes('por ver') || estadoLower.includes('plan to watch')) {
              setStatsLocales(prev => ({ ...prev, porVer: Math.max(0, prev.porVer + (agregado ? 1 : -1)) }));
            }
          }
        }} />
        <button className={styles.leftBtn} onClick={() => navigate('/comunidades')}>
          <Users size={16} /> Ver Comunidades
        </button>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <button 
            className={`${styles.leftBtn} ${isFavoritoLocal ? styles.favBtnActive : ''}`}
            onClick={async () => {
              if (!estaAutenticado) {
                return navigate('/auth', { state: { message: 'Debes iniciar sesión para acceder a esta función' } })
              }
              
              const totalFavs = lista.filter((l: { esFavorito?: boolean }) => l.esFavorito).length
              if (!isFavoritoLocal && totalFavs >= 4) {
                setFavError('Límite de 4 favoritos alcanzado.')
                setTimeout(() => setFavError(''), 3000)
                return
              }

              if (loadingFav) return
              setLoadingFav(true)
              
              // Optimistic UI Update local
              setIsFavoritoLocal(!isFavoritoLocal)
              setStatsLocales(prev => ({
                ...prev,
                favoritos: Math.max(0, prev.favoritos + (!isFavoritoLocal ? 1 : -1))
              }))

              try {
                const nuevoEstado = await toggleFavorito(anime.externalId)
                setIsFavoritoLocal(nuevoEstado)
              } catch (err: unknown) {
                setIsFavoritoLocal(isFavoritoLocal) // rollback
                const e = err as { response?: { data?: { error?: string } } }
                setFavError(e.response?.data?.error || 'Error al actualizar favoritos')
                setTimeout(() => setFavError(''), 3000)
              } finally {
                setLoadingFav(false)
              }
            }}
            disabled={loadingFav}
          >
            <Star size={16} fill={isFavoritoLocal ? "currentColor" : "none"} /> 
            {isFavoritoLocal ? 'Favorito' : 'Añadir Favorito'}
          </button>
          {favError && (
            <span style={{ color: 'var(--color-error)', fontSize: '12px', textAlign: 'center' }}>
              {favError}
            </span>
          )}
        </div>

        {/* ── Dónde Ver ── */}
        <DondeVerPanel
          tituloAnime={anime.titulo}
          streamingLinks={anime.streamingLinks ?? null}
        />
        
        <button 
          className={`${styles.leftBtn} ${styles.reviewBtn}`}
          onClick={() => {
            if (!estaAutenticado) {
              return navigate('/auth', { state: { message: 'Debes iniciar sesión para acceder a esta función' } })
            }
            if (!showReviewForm) setShowReviewForm(true);
            setTimeout(() => document.getElementById('reviewSection')?.scrollIntoView({ behavior: 'smooth' }), 100);
          }}
        >
          <Edit3 size={16} /> Escribir reseña
        </button>
      </div>
    </aside>
  )
}
