import React from 'react'
import styles from '../pages/AjustesPage.module.css'

/** Bloque de ajustes: título en pequeño y una tarjeta con filas */
export const Grupo: React.FC<{ titulo: string; peligro?: boolean; children: React.ReactNode }> = ({ titulo, peligro, children }) => (
  <section className={styles.grupo}>
    <h2 className={`${styles.grupoTitulo} ${peligro ? styles.grupoTituloPeligro : ''}`}>{titulo}</h2>
    <div className={`${styles.tarjeta} ${peligro ? styles.tarjetaPeligro : ''}`}>{children}</div>
  </section>
)

/**
 * Fila de ajuste: texto a la izquierda y control a la derecha.
 * `apilar` pone el control debajo del texto en móvil (para botones anchos).
 */
export const Fila: React.FC<{
  titulo: string
  descripcion?: React.ReactNode
  apilar?: boolean
  children?: React.ReactNode
}> = ({ titulo, descripcion, apilar, children }) => (
  <div className={`${styles.fila} ${apilar ? styles.filaApilable : ''}`}>
    <div className={styles.filaTexto}>
      <p className={styles.filaTitulo}>{titulo}</p>
      {descripcion && <p className={styles.filaDesc}>{descripcion}</p>}
    </div>
    {children && <div className={styles.filaAccion}>{children}</div>}
  </div>
)

export const Interruptor: React.FC<{ activo: boolean; onCambiar: () => void; etiqueta: string; deshabilitado?: boolean }> = ({
  activo, onCambiar, etiqueta, deshabilitado,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={activo}
    aria-label={etiqueta}
    disabled={deshabilitado}
    className={`${styles.interruptor} ${activo ? styles.interruptorOn : ''}`}
    onClick={onCambiar}
  >
    <span className={styles.interruptorBola} />
  </button>
)

export interface MensajeAjuste {
  tipo: 'exito' | 'error'
  texto: string
}

export const Aviso: React.FC<{ mensaje: MensajeAjuste | null }> = ({ mensaje }) =>
  mensaje ? (
    <p className={mensaje.tipo === 'exito' ? styles.avisoExito : styles.avisoError} role={mensaje.tipo === 'error' ? 'alert' : 'status'}>
      {mensaje.texto}
    </p>
  ) : null
