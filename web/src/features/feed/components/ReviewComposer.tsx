import React, { useState, useEffect, useRef } from 'react'
import { Search, X } from 'lucide-react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import styles from './ReviewComposer.module.css'

export const ReviewComposer: React.FC<{ onReviewPosted?: (review: { id?: string }) => void }> = ({ onReviewPosted }) => {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [animeSeleccionado, setAnimeSeleccionado] = useState<{ id?: string, externalId?: string | number, titulo?: string, imagenUrl?: string } | null>(null)
  
  const [calificacion, setCalificacion] = useState(0)
  const [hoverCalif, setHoverCalif] = useState(0)
  const [contenido, setContenido] = useState('')
  const [spoiler, setSpoiler] = useState(false)
  const [esPublica, setEsPublica] = useState(true)
  const [forceHideResults, setForceHideResults] = useState(false)

  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query)
      setForceHideResults(false)
    }, 400)
    return () => clearTimeout(timer)
  }, [query])

  const { data: resultados = [], isLoading: buscando } = useQuery({
    queryKey: ['animes-search', debouncedQuery],
    queryFn: async () => {
      if (debouncedQuery.trim().length < 3) return []
      const res = await api.get(`/api/animes?search=${encodeURIComponent(debouncedQuery)}&limit=5`)
      return res.data
    },
    enabled: debouncedQuery.trim().length >= 3,
    staleTime: 5 * 60 * 1000
  })

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setForceHideResults(true)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const enviarMutation = useMutation({
    mutationFn: async (payload: unknown) => {
      const res = await api.post('/api/resenas', payload)
      return res.data
    },
    onSuccess: (data) => {
      if (onReviewPosted) onReviewPosted(data)
      setAnimeSeleccionado(null)
      setQuery('')
      setCalificacion(0)
      setContenido('')
      setSpoiler(false)
      setEsPublica(true)
    },
    onError: (err) => {
      console.error(err)
    }
  })

  const handleSubmit = () => {
    if (!animeSeleccionado || calificacion === 0) return
    enviarMutation.mutate({
      animeId: animeSeleccionado.id ?? (animeSeleccionado.externalId?.toString() || ""),
      calificacion,
      contenido,
      contieneSpoiler: spoiler,
      esPublica
    })
  }

  const showDropdown = debouncedQuery.trim().length >= 3 && resultados.length > 0 && !forceHideResults && !animeSeleccionado

  return (
    <div className={styles.composerCard}>
      <h3 className={styles.title}>Escribir una reseña</h3>
      
      {!animeSeleccionado ? (
        <div className={styles.searchWrapper} ref={dropdownRef}>
          <Search className={styles.searchIcon} size={18} />
          <input 
            type="text" 
            placeholder="Buscar anime para reseñar..." 
            className={styles.searchInput}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {buscando && <div className={styles.spinner}></div>}
          
          {showDropdown && (
            <div className={styles.dropdown}>
              {resultados.map((anime: { externalId: string, titulo?: string, anio?: number | string, imagenUrl?: string }) => (
                <button 
                  key={anime.externalId} 
                  className={styles.dropdownItem}
                  onClick={() => {
                    setAnimeSeleccionado(anime)
                    setForceHideResults(true)
                    setQuery('')
                  }}
                >
                  <img src={anime.imagenUrl} alt={anime.titulo} className={styles.dropdownThumb} />
                  <div className={styles.dropdownInfo}>
                    <p className={styles.dropdownTitle}>{anime.titulo}</p>
                    <p className={styles.dropdownYear}>{anime.anio || 'TBA'}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className={styles.selectedAnime}>
          <img src={animeSeleccionado.imagenUrl} alt={animeSeleccionado.titulo} className={styles.selectedThumb} />
          <div className={styles.selectedInfo}>
            <div className={styles.selectedHeader}>
              <h4>{animeSeleccionado.titulo}</h4>
              <button className={styles.btnRemove} onClick={() => setAnimeSeleccionado(null)}>
                <X size={16} />
              </button>
            </div>
            
            <div className={styles.ratingSection}>
              <div className={styles.stars}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(star => (
                  <button
                    key={star}
                    type="button"
                    className={`${styles.starBtn} ${star <= (hoverCalif || calificacion) ? styles.starActive : ''}`}
                    onMouseEnter={() => setHoverCalif(star)}
                    onMouseLeave={() => setHoverCalif(0)}
                    onClick={() => setCalificacion(star)}
                  >
                    ★
                  </button>
                ))}
              </div>
              <span className={styles.ratingValue}>{calificacion > 0 ? `${calificacion}/10` : 'Sin calificar'}</span>
            </div>
          </div>
        </div>
      )}

      {animeSeleccionado && (
        <div className={styles.formContent}>
          <textarea 
            placeholder="¿Qué te pareció este anime?" 
            className={styles.textarea}
            value={contenido}
            onChange={e => setContenido(e.target.value)}
            rows={4}
          />
          
          <div className={styles.actions}>
            <label className={styles.spoilerToggle}>
              <input type="checkbox" checked={spoiler} onChange={e => setSpoiler(e.target.checked)} />
              <span>Contiene spoilers</span>
            </label>
            <label className={styles.spoilerToggle}>
              <input type="checkbox" checked={!esPublica} onChange={e => setEsPublica(!e.target.checked)} />
              <span>Privada</span>
            </label>
            
            <button 
              className={styles.btnSubmit} 
              disabled={!animeSeleccionado || calificacion === 0 || enviarMutation.isPending}
              onClick={handleSubmit}
            >
              {enviarMutation.isPending ? 'Publicando...' : 'Publicar'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
