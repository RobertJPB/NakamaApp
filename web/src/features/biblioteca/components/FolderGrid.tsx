import React from 'react'
import styles from '../pages/BibliotecaPage.module.css'
import { Heart, Clock, Eye, CheckSquare, Tv, Film } from 'lucide-react'

// Función para determinar el ícono según el nombre de la lista
const getIconForList = (nombre: string) => {
  const nombreLower = nombre.toLowerCase()
  if (nombreLower.includes('me gusta')) return <Heart size={20} className={styles.folderIcon} color="#ff4757" />
  if (nombreLower.includes('por ver') || nombreLower.includes('plan to watch')) return <Clock size={20} className={styles.folderIcon} color="#ffa502" />
  if (nombreLower.includes('viendo') || nombreLower.includes('watching')) return <Eye size={20} className={styles.folderIcon} color="#27ae60" />
  if (nombreLower.includes('terminado') || nombreLower.includes('completed')) return <CheckSquare size={20} className={styles.folderIcon} color="#1e90ff" />
  if (nombreLower.includes('series')) return <Tv size={20} className={styles.folderIcon} color="#9c88ff" />
  if (nombreLower.includes('películas') || nombreLower.includes('peliculas') || nombreLower.includes('movies')) return <Film size={20} className={styles.folderIcon} color="#ff6b81" />
  return null
}

import type { ColumnaLista, EntradaBiblioteca } from '@nakama/shared'
import { perteneceALista } from '../perteneceALista'

interface Props {
  cargando: boolean
  columnas: ColumnaLista[]
  lista: EntradaBiblioteca[]
  setListaSeleccionada: (col: ColumnaLista | null) => void
}

export const FolderGrid: React.FC<Props> = ({
  cargando,
  columnas,
  lista,
  setListaSeleccionada
}) => {
  return (
    <div className={styles.folderGrid}>
      {cargando && columnas.length === 0 ? (
        <div className={styles.folderCard}>Cargando...</div>
      ) : (
        columnas.map((col) => {
          const animesEnColumna = lista.filter((e: { estados?: string[]; usuarioId?: string }) => perteneceALista(e, col))

          return (
            <div role="button" tabIndex={0} 
              key={col.id} 
              className={styles.folderCard}
              onClick={() => setListaSeleccionada(col)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setListaSeleccionada(col); } }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', width: '100%', alignItems: 'flex-start' }}>
              {col.imagenUrl && (
                <div style={{ width: '100%', height: '120px', marginBottom: '12px', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                  <img src={col.imagenUrl} alt={col.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '12px' }}>
                <div className={styles.folderName} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>{getIconForList(col.nombre)}</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', marginLeft: '8px' }}>{col.nombre}</span>
                </div>
                <span className={styles.folderCount}>{animesEnColumna.length}</span>
              </div>
              {col.descripcion && (
                <div style={{ marginTop: '8px', fontSize: 'var(--text-sm)', color: 'var(--color-texto-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {col.descripcion}
                </div>
              )}
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
