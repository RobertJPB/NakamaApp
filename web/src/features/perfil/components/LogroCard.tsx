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
  logro: Logro
}

export const LogroCard: React.FC<LogroCardProps> = ({ logro }) => {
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
      </div>
    </div>
  )
}
