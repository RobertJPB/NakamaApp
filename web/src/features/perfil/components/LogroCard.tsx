import React from 'react'
import { getPixelSvgForLogro, sanitizeLogroSvg } from '../../../lib/achievements'
import styles from './LogroCard.module.css'

export interface Logro {
  id: string;
  nombre: string;
  descripcion: string;
  imagenUrl?: string | null;
  condicion: string;
  obtenido?: boolean;
  desbloqueado?: boolean;
  obtenidoEn?: string | null;
}

interface LogroCardProps {
  logro: Logro
  esMio?: boolean
  equipado?: boolean
  onEquipar?: () => void
}

export const LogroCard: React.FC<LogroCardProps> = ({ logro, esMio, equipado, onEquipar }) => {
  const isObtenido = (logro.obtenido ?? logro.desbloqueado) ?? false
  const isBloqueado = !isObtenido
  const svgContent = sanitizeLogroSvg(getPixelSvgForLogro(logro))

  return (
    <div className={`${styles.logroCard} ${isBloqueado ? styles.bloqueado : ''}`}>
      <div className={styles.imagenContainer}>
        {logro.imagenUrl && (logro.imagenUrl.startsWith('http') || logro.imagenUrl.startsWith('/')) ? (
          <img src={logro.imagenUrl} alt={logro.nombre} className={styles.imagen} />
        ) : (
          <div 
            style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        )}
      </div>
      <div className={styles.info}>
        <h4 className={styles.nombre}>{logro.nombre}</h4>
        <p className={styles.descripcion}>{logro.descripcion}</p>
        {isObtenido && logro.obtenidoEn && (
          <span className={styles.fecha}>
            Obtenido el {new Date(logro.obtenidoEn).toLocaleDateString()}
          </span>
        )}
        
        {/* Lógica de Equipar */}
        {isObtenido && onEquipar && (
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
