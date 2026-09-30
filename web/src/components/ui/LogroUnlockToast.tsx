import React, { useEffect, useRef, useState } from 'react'
import styles from './LogroUnlockToast.module.css'
import DOMPurify from 'dompurify'

interface LogroUnlockToastProps {
  nombre: string
  descripcion: string
  imagenUrl?: string
  icono?: string
  onDone?: () => void
}

// Pixel-art SVG genérico de trofeo para el toast
const TROPHY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
  <rect x="4" y="1" width="8" height="2" fill="#f90"/>
  <rect x="3" y="3" width="10" height="6" fill="#ffd700"/>
  <rect x="4" y="4" width="8" height="4" fill="#ffb300"/>
  <rect x="6" y="5" width="4" height="2" fill="#ffe082"/>
  <rect x="5" y="9" width="6" height="2" fill="#f90"/>
  <rect x="3" y="11" width="10" height="2" fill="#ffd700"/>
  <rect x="2" y="13" width="12" height="2" fill="#ccc"/>
</svg>`

export const LogroUnlockToast: React.FC<LogroUnlockToastProps> = ({
  nombre,
  descripcion,
  imagenUrl,
  icono,
  onDone,
}) => {
  const [phase, setPhase] = useState<'enter' | 'show' | 'exit'>('enter')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    // enter → show después de que termine la animación de entrada (600ms)
    timerRef.current = setTimeout(() => setPhase('show'), 600)
    // show → exit después de 4s
    const exitTimer = setTimeout(() => setPhase('exit'), 4600)
    // llamar onDone al terminar la animación de salida (600ms)
    const doneTimer = setTimeout(() => onDone?.(), 5200)

    return () => {
      clearTimeout(timerRef.current!)
      clearTimeout(exitTimer)
      clearTimeout(doneTimer)
    }
  }, [onDone])

  return (
    <div
      className={`${styles.wrapper} ${styles[phase]}`}
      role="alert"
      aria-live="assertive"
    >
      {/* Partículas de fondo */}
      <div className={styles.particles}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className={`${styles.particle} ${styles[`p${i}`]}`} />
        ))}
      </div>

      {/* Borde brillante animado */}
      <div className={styles.glowBorder} />

      {/* Contenido */}
      <div className={styles.content}>
        {/* Ícono pixel-art */}
        <div className={styles.iconWrap}>
          <div className={styles.iconInner}>
            {imagenUrl ? (
              <img src={imagenUrl} alt={nombre} className={styles.iconImg} />
            ) : icono ? (
              <span className={styles.iconEmoji}>{icono}</span>
            ) : (
              <span
                className={styles.iconSvg}
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(TROPHY_SVG) }}
              />
            )}
          </div>
          {/* Brillo del icono */}
          <div className={styles.iconGlow} />
        </div>

        {/* Texto */}
        <div className={styles.text}>
          <div className={styles.label}>¡Logro desbloqueado!</div>
          <div className={styles.title}>{nombre}</div>
          <div className={styles.desc}>{descripcion}</div>
        </div>

        {/* Trofeo decorativo derecha */}
        <div className={styles.trophyDecor}>🏆</div>
      </div>

      {/* Barra de progreso del tiempo */}
      <div className={styles.timerBar} />
    </div>
  )
}
