import React from 'react'
import { useAnimePopulares } from '../../hooks/useAnime'
import styles from './MuroPortadas.module.css'

interface AnimePortada {
  externalId: string
  imagenUrl?: string
}

interface MuroPortadasProps {
  /** Número de columnas del muro (3 en móvil, 4 en escritorio) */
  columnas?: number
  className?: string
}

// Kitsu ofrece tamaños: para el muro basta la versión pequeña
const portadaPequena = (url: string) => url.replace(/\/(large|original)\.(jpg|png)$/i, '/small.$2')

/**
 * Muro decorativo de portadas de anime populares, en columnas inclinadas que se
 * desvanecen hacia el fondo. Reutiliza la caché de "populares" de la portada.
 */
export const MuroPortadas: React.FC<MuroPortadasProps> = ({ columnas = 4, className }) => {
  const { animes } = useAnimePopulares(1)
  const portadas = (animes as AnimePortada[])
    .map(a => a.imagenUrl)
    .filter((u): u is string => !!u)
    .map(portadaPequena)

  const porColumna = 4
  const cols = Array.from({ length: columnas }, (_, c) =>
    Array.from({ length: porColumna }, (_, i) => portadas[(c * porColumna + i) % Math.max(portadas.length, 1)])
  )

  return (
    <div className={`${styles.muro} ${className ?? ''}`} aria-hidden="true">
      <div className={styles.columnas} style={{ gridTemplateColumns: `repeat(${columnas}, 1fr)` }}>
        {cols.map((col, c) => (
          <div key={c} className={styles.columna} data-par={c % 2 === 1 || undefined}>
            {col.map((src, i) =>
              src
                ? <img key={i} src={src} alt="" className={styles.portada} loading="lazy" decoding="async" />
                : <span key={i} className={`${styles.portada} ${styles.vacia}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
