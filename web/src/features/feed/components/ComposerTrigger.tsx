import React from 'react'
import { Image as ImageIcon, BarChart2 } from 'lucide-react'
import { useAuthStore } from '../../../store/authStore'
import styles from './ComposerTrigger.module.css'

interface ComposerTriggerProps {
  onClick: () => void
}

export const ComposerTrigger: React.FC<ComposerTriggerProps> = ({ onClick }) => {
  const usuario = useAuthStore(s => s.usuario)
  const [imgError, setImgError] = React.useState(false)

  if (!usuario) return null

  const avatarSrc = (usuario.avatarUrl && usuario.avatarUrl !== 'null') 
    ? usuario.avatarUrl 
    : null

  return (
    <div role="button" tabIndex={0} className={styles.container} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={onClick}>
      <div className={styles.avatarWrap}>
        <div className={styles.avatar}>
          {avatarSrc && !imgError ? (
            <img src={avatarSrc} alt="Avatar" onError={() => setImgError(true)} />
          ) : (
            <span>{usuario.nombreDisplay?.charAt(0).toUpperCase() || usuario.username?.charAt(0).toUpperCase() || '?'}</span>
          )}
        </div>
        {!!usuario.marcoUrl && (
          <img src={usuario.marcoUrl} alt="Marco" className={styles.marcoOverlay} />
        )}
      </div>
      <div className={styles.inputBox}>
        <span>¿Tienes algo en mente?</span>
      </div>
      {/* Accesos decorativos, igual que en las comunidades: todo el bloque abre el editor */}
      <div className={styles.acciones} aria-hidden="true">
        <ImageIcon size={24} />
        <BarChart2 size={24} />
      </div>
    </div>
  )
}
