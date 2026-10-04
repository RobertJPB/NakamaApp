import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, Crown, ShieldAlert, UserMinus, Ban, Check, UserPlus } from 'lucide-react'
import { useAuth } from '../../../hooks/useAuth'
import styles from './ComunidadMiembrosModal.module.css'

interface Props {
  isOpen: boolean
  onClose: () => void
  miembros: { rol?: string, usuario: { id: string, username: string, avatarUrl?: string, nombreDisplay?: string } }[]
  solicitudes?: { id: string, usuario: { id: string, username: string, avatarUrl?: string, nombreDisplay?: string } }[]
  miRol: 'admin' | 'moderador' | 'miembro' | null
  creadorId?: string | null
  onExpulsar: (usuarioId: string, banear?: boolean) => void | Promise<unknown>
  onCambiarRol: (usuarioId: string, rol: string) => void
  onResponderSolicitud?: (solicitudId: string, aceptar: boolean) => void
}

export const ComunidadMiembrosModal: React.FC<Props> = ({ 
  isOpen, onClose, miembros, solicitudes = [], miRol, creadorId, onExpulsar, onCambiarRol, onResponderSolicitud 
}) => {
  const { usuario } = useAuth()
  const [objetivoExpulsion, setObjetivoExpulsion] = useState<{ id: string, nombre: string } | null>(null)
  const [tabActiva, setTabActiva] = useState<'miembros' | 'solicitudes'>('miembros')

  if (!isOpen) return null

  const esAdminOrMod = miRol === 'admin' || miRol === 'moderador'

  const confirmarExpulsion = async (banear: boolean) => {
    if (!objetivoExpulsion) return
    await onExpulsar(objetivoExpulsion.id, banear)
    setObjetivoExpulsion(null)
  }

  return (
    <div role="button" tabIndex={0} className={styles.overlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={onClose}>
      <div role="button" tabIndex={0} className={styles.modal} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Gestión de la Comunidad</h2>
          <button className={styles.btnClose} onClick={onClose}><X size={20} /></button>
        </div>

        {esAdminOrMod && (
          <div style={{ display: 'flex', borderBottom: '1px solid var(--color-borde-suave)', padding: '0 16px', gap: '16px' }}>
            <button 
              onClick={() => setTabActiva('miembros')}
              style={{
                background: 'none', border: 'none', padding: '12px 4px', cursor: 'pointer',
                fontWeight: 600, color: tabActiva === 'miembros' ? 'var(--color-acento)' : 'var(--color-texto-suave)',
                borderBottom: tabActiva === 'miembros' ? '2px solid var(--color-acento)' : '2px solid transparent'
              }}
            >
              Miembros ({miembros.length})
            </button>
            <button 
              onClick={() => setTabActiva('solicitudes')}
              style={{
                background: 'none', border: 'none', padding: '12px 4px', cursor: 'pointer',
                fontWeight: 600, color: tabActiva === 'solicitudes' ? 'var(--color-acento)' : 'var(--color-texto-suave)',
                borderBottom: tabActiva === 'solicitudes' ? '2px solid var(--color-acento)' : '2px solid transparent',
                display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              Solicitudes ({solicitudes.length})
              {solicitudes.length > 0 && (
                <span style={{ background: '#ff4757', color: '#fff', fontSize: '0.7rem', borderRadius: '50%', padding: '2px 6px', fontWeight: 'bold' }}>
                  {solicitudes.length}
                </span>
              )}
            </button>
          </div>
        )}
        
        <div className={styles.content}>
          {tabActiva === 'miembros' && (
            <>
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
            </>
          )}

          {tabActiva === 'solicitudes' && (
            <>
              {solicitudes.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--color-texto-suave)', padding: '24px 0' }}>
                  No hay solicitudes pendientes de aprobación.
                </p>
              ) : (
                solicitudes.map(s => {
                  const u = s.usuario
                  return (
                    <div key={s.id} className={styles.miembroRow}>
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
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-texto-suave)' }}>
                          Solicitó unirse
                        </span>
                      </div>

                      <div className={styles.actions} style={{ gap: '8px' }}>
                        <button 
                          style={{
                            background: '#2ed573', color: '#fff', border: 'none', borderRadius: '6px',
                            padding: '6px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                            fontWeight: 600, fontSize: '0.82rem'
                          }}
                          onClick={() => onResponderSolicitud?.(s.id, true)}
                          title="Aceptar solicitud"
                        >
                          <Check size={14} /> Aceptar
                        </button>
                        <button 
                          style={{
                            background: 'transparent', color: '#ff4757', border: '1px solid #ff4757', borderRadius: '6px',
                            padding: '6px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                            fontWeight: 600, fontSize: '0.82rem'
                          }}
                          onClick={() => onResponderSolicitud?.(s.id, false)}
                          title="Rechazar solicitud"
                        >
                          <X size={14} /> Rechazar
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </>
          )}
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
