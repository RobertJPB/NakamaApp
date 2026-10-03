import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, Crown, ShieldAlert, UserMinus, Ban } from 'lucide-react'
import { useAuth } from '../../../hooks/useAuth'
import styles from './ComunidadMiembrosModal.module.css'

interface Props {
  isOpen: boolean
  onClose: () => void
  miembros: { rol?: string, usuario: { id: string, username: string, avatarUrl?: string, nombreDisplay?: string } }[]
  miRol: 'admin' | 'moderador' | 'miembro' | null
  creadorId?: string | null
  onExpulsar: (usuarioId: string, banear?: boolean) => void | Promise<unknown>
  onCambiarRol: (usuarioId: string, rol: string) => void
}

export const ComunidadMiembrosModal: React.FC<Props> = ({ 
  isOpen, onClose, miembros, miRol, creadorId, onExpulsar, onCambiarRol 
}) => {
  const { usuario } = useAuth()
  const [objetivoExpulsion, setObjetivoExpulsion] = useState<{ id: string, nombre: string } | null>(null)

  if (!isOpen) return null

  const confirmarExpulsion = async (banear: boolean) => {
    if (!objetivoExpulsion) return
    await onExpulsar(objetivoExpulsion.id, banear)
    setObjetivoExpulsion(null)
  }

  return (
    <div role="button" tabIndex={0} className={styles.overlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={onClose}>
      <div role="button" tabIndex={0} className={styles.modal} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Miembros de la Comunidad</h2>
          <button className={styles.btnClose} onClick={onClose}><X size={20} /></button>
        </div>
        
        <div className={styles.content}>
          {miembros.length === 0 && (
            <p style={{ textAlign: 'center', color: 'var(--color-texto-muted)' }}>
              No hay miembros que mostrar.
            </p>
          )}

          {miembros.map(m => {
            const u = m.usuario
            const isMe = u.id === usuario?.id
            
            // Permisos
            const esCreador = !!creadorId && u.id === creadorId
            const canKick = !isMe && !esCreador && (miRol === 'admin' || (miRol === 'moderador' && m.rol === 'miembro'))
            const canMod = !isMe && !esCreador && miRol === 'admin'

            return (
              <div key={u.id} className={styles.miembroRow}>
                <Link to={`/perfil/${u.username}`} className={styles.avatarContainer} onClick={onClose}>
                  {u.avatarUrl ? (
                    <img src={u.avatarUrl} alt={u.username} className={styles.avatarImg} />
                  ) : (
                    <span>{u.username[0].toUpperCase()}</span>
                  )}
                </Link>
                
                <div className={styles.userInfo}>
                  <Link to={`/perfil/${u.username}`} className={styles.userName} onClick={onClose}>
                    {u.nombreDisplay || u.username}
                  </Link>
                  <span className={`${styles.roleBadge} ${styles['role_' + m.rol]}`}>
                    {m.rol}
                  </span>
                </div>

                <div className={styles.actions}>
                  {canMod && m.rol === 'miembro' && (
                    <button 
                      className={styles.btnAction} 
                      onClick={() => onCambiarRol(u.id, 'moderador')}
                      title="Nombrar Moderador"
                    >
                      <Crown size={16} />
                    </button>
                  )}
                  {canMod && m.rol === 'moderador' && (
                    <button 
                      className={styles.btnAction} 
                      onClick={() => onCambiarRol(u.id, 'miembro')}
                      title="Quitar Moderador"
                    >
                      <ShieldAlert size={16} />
                    </button>
                  )}
                  {canKick && (
                    <button 
                      className={`${styles.btnAction} ${styles.btnDanger}`} 
                      onClick={() => setObjetivoExpulsion({ id: u.id, nombre: u.nombreDisplay || u.username })}
                      title="Expulsar"
                      aria-label={`Expulsar a ${u.username}`}
                    >
                      <UserMinus size={16} />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {objetivoExpulsion && (
          <div className={styles.confirmBox} role="alertdialog" aria-label="Confirmar expulsión">
            <p className={styles.confirmText}>
              ¿Qué quieres hacer con <strong>{objetivoExpulsion.nombre}</strong>?
            </p>
            <div className={styles.confirmActions}>
              <button className={styles.btnAction} onClick={() => setObjetivoExpulsion(null)}>
                Cancelar
              </button>
              <button className={`${styles.btnAction} ${styles.btnDanger}`} onClick={() => confirmarExpulsion(false)}>
                <UserMinus size={14} /> Solo expulsar
              </button>
              <button className={`${styles.btnAction} ${styles.btnDangerSolid}`} onClick={() => confirmarExpulsion(true)}>
                <Ban size={14} /> Expulsar y banear
              </button>
            </div>
            <p className={styles.confirmHint}>Un usuario baneado no podrá volver a unirse a esta comunidad.</p>
          </div>
        )}
      </div>
    </div>
  )
}
