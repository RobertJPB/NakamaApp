import React from 'react'
export interface Logro {
  id: string;
  nombre: string;
  descripcion: string;
  imagenUrl: string;
  condicion: string;
  obtenido: boolean;
  obtenidoEn: string | null;
}
import styles from './LogroCard.module.css'

interface LogroCardProps {
  logro: Logro | any
  esMio?: boolean
  equipado?: boolean
  onEquipar?: () => void
}

export const LogroCard: React.FC<LogroCardProps> = ({ logro, esMio, equipado, onEquipar }) => {
  const isBloqueado = !logro.obtenido

  return (
    <div className={`${styles.logroCard} ${isBloqueado ? styles.bloqueado : ''}`}>
      <div className={styles.imagenContainer}>
        {logro.imagenUrl ? (
          <img src={logro.imagenUrl} alt={logro.nombre} className={styles.imagen} />
        ) : (
          <div className={styles.placeholderImagen} />
        )}
      </div>
      <div className={styles.info}>
        <h4 className={styles.nombre}>{logro.nombre}</h4>
        <p className={styles.descripcion}>{logro.descripcion}</p>
        {logro.obtenido && logro.obtenidoEn && (
          <span className={styles.fecha}>
            Obtenido el {new Date(logro.obtenidoEn).toLocaleDateString()}
          </span>
        )}
        
        {/* Lógica de Equipar */}
        {!isBloqueado && esMio && onEquipar && (
          <button 
            className={`${styles.btnEquipar} ${equipado ? styles.btnEquipado : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              onEquipar()
            }}
            style={{ marginTop: 8, padding: '4px 8px', fontSize: '0.75rem', cursor: 'pointer', borderRadius: 4, border: 'none', background: equipado ? 'var(--color-surface-3)' : 'var(--color-primario)', color: '#fff' }}
          >
            {equipado ? 'Desequipar' : 'Equipar'}
          </button>
        )}
      </div>
    </div>
  )
}
