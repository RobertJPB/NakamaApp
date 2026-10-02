import React from 'react'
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
    : (((usuario as any).user_metadata?.avatar_url && (usuario as any).user_metadata?.avatar_url !== 'null') ? (usuario as any).user_metadata.avatar_url : null)

  return (
    <div role="button" tabIndex={0} className={styles.container} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={onClick}>
      <div className={styles.avatarWrap}>
        <div className={styles.avatar}>
          {avatarSrc && !imgError ? (
            <img src={avatarSrc} alt="Avatar" onError={() => setImgError(true)} />
          ) : (
            <span>{usuario.nombreDisplay?.charAt(0).toUpperCase() || usuario.username?.charAt(0).toUpperCase() || (usuario as any).user_metadata?.username?.charAt(0).toUpperCase() || '?'}</span>
          )}
        </div>
        {!!(usuario as any)?.marcoUrl && (
          <img src={(usuario as any).marcoUrl} alt="Marco" className={styles.marcoOverlay} />
        )}
      </div>
      <div className={styles.inputBox}>
        <span>¿Tienes algo en mente?</span>
      </div>
    </div>
  )
}
