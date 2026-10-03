import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Layout } from '../../../components/shared/Layout'
import { api } from '../../../lib/axios'
import { useAuth } from '../../../hooks/useAuth'
import { Bell, AlertTriangle, Shield, User, Lock, Palette, Moon, Sun, UserX } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { useTheme } from '../../../hooks/useTheme'
import styles from './AjustesPage.module.css'

export const AjustesPage: React.FC = () => {
  const { usuario } = useAuth()
  const [activeTab, setActiveTab] = useState<'cuenta' | 'privacidad' | 'notificaciones' | 'apariencia' | 'legal'>('cuenta')



  return (
    <Layout>
      <div className={styles.page}>
        <div className={styles.container}>
          
          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Configuración</h1>
            <p className={styles.pageSubtitle}>Administra tu cuenta, privacidad y preferencias</p>
          </div>

          <aside className={styles.sidebar}>
            <button 
              className={`${styles.tab} ${activeTab === 'cuenta' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('cuenta')}
            >
              <User size={18} /> Mi Cuenta
            </button>
            <button 
              className={`${styles.tab} ${activeTab === 'privacidad' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('privacidad')}
            >
              <Shield size={18} /> Privacidad
            </button>
            <button 
              className={`${styles.tab} ${activeTab === 'notificaciones' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('notificaciones')}
            >
              <Bell size={18} /> Notificaciones
            </button>
            <button 
              className={`${styles.tab} ${activeTab === 'apariencia' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('apariencia')}
            >
              <Palette size={18} /> Apariencia
            </button>
            <button 
              className={`${styles.tab} ${activeTab === 'legal' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('legal')}
            >
              <Shield size={18} /> Legal
            </button>
          </aside>

          <main className={styles.content}>
            {activeTab === 'cuenta' && <AjustesCuenta correo={usuario?.email || 'usuario@ejemplo.com'} />}
            {activeTab === 'privacidad' && <AjustesPrivacidad />}
            {activeTab === 'notificaciones' && <AjustesNotificaciones />}
            {activeTab === 'apariencia' && <AjustesApariencia />}
            {activeTab === 'legal' && <AjustesLegal />}
          </main>

        </div>
      </div>
    </Layout>
  )
}
// --- Sub-componentes para cada pestaña ---

const AjustesCuenta = ({ correo }: { correo: string }) => {
  const [enviando, setEnviando] = useState(false)
  const [mensajePass, setMensajePass] = useState('')

  const handlePasswordChange = async () => {
    if (!correo) return
    setEnviando(true)
    setMensajePass('')
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(correo, {
        redirectTo: `${window.location.origin}/auth?reset=true`,
      })
      if (error) throw error
      setMensajePass('Correo de recuperación enviado. Revisa tu bandeja de entrada o spam.')
    } catch (error: unknown) {
      setMensajePass('Ocurrió un error al intentar enviar el correo. Por favor, intenta de nuevo más tarde.')
    } finally {
      setEnviando(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (window.confirm('¿Estás SEGURO de que deseas eliminar tu cuenta permanentemente? Esta acción no se puede deshacer.')) {
      try {
        await api.delete('/api/usuarios/me')
        await supabase.auth.signOut()
        window.location.href = '/'
      } catch (error) {
        alert('Ocurrió un error al eliminar la cuenta.')
      }
    }
  }

  return (
    <>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Detalles de la Cuenta</h2>
        
        <div className={styles.field}>
          <label className={styles.label}>Correo Electrónico</label>
          <input className={styles.input} type="email" value={correo} disabled />
          <span style={{ fontSize: '12px', color: 'var(--color-texto-muted)', marginTop: '4px' }}>
            Tu correo electrónico no es público.
          </span>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Contraseña y Autenticación</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ fontSize: '14px', color: 'var(--color-texto-suave)' }}>
            ¿Necesitas actualizar tu contraseña? Te enviaremos un correo con un enlace seguro para restablecerla.
          </p>
          <button className={styles.btnSave} onClick={handlePasswordChange} disabled={enviando || !correo}>
            <Lock size={16} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'text-bottom' }} />
            {enviando ? 'Enviando...' : 'Cambiar Contraseña'}
          </button>
          {mensajePass && (
            <p className={!mensajePass.includes('Error') ? styles.msgExito : styles.msgError}>
              {mensajePass}
            </p>
          )}
        </div>
      </section>

      <section className={styles.section} style={{ borderColor: 'rgba(255, 71, 87, 0.3)' }}>
        <h2 className={styles.sectionTitle} style={{ color: '#ff4757' }}>Zona Peligrosa</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <button className={styles.btnDanger} onClick={handleDeleteAccount}>
            <AlertTriangle size={16} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'text-bottom' }} />
            Eliminar Cuenta
          </button>
        </div>
      </section>
    </>
  )
}

const AjustesPrivacidad = () => {
  const [form, setForm] = useState({
    perfilPrivado: false,
    resenasPublicas: true,
    listasPublicas: true
  })
  const [msg, setMsg] = useState('')

  const { data } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await api.get('/api/usuarios/me')
      return res.data
    },
    staleTime: 5 * 60 * 1000
  })

  useEffect(() => {
    if (data) {
      setForm({
        perfilPrivado: data.perfilPrivado ?? false,
        resenasPublicas: data.resenasPublicas ?? true,
        listasPublicas: data.listasPublicas ?? true,
      })
    }
  }, [data])

  const guardarMutation = useMutation({
    mutationFn: async () => {
      await api.put('/api/usuarios/me', form)
    },
    onSuccess: () => {
      setMsg('Cambios de privacidad guardados.')
      setTimeout(() => setMsg(''), 3000)
    },
    onError: () => {
      setMsg('Error al guardar cambios.')
    }
  })

  const guardar = () => {
    setMsg('')
    guardarMutation.mutate()
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Visibilidad y Privacidad</h2>
      <p style={{ fontSize: '14px', color: 'var(--color-texto-suave)', marginBottom: '16px' }}>
        Controla quién puede ver tus contenidos e interactuar contigo en Nakama.
      </p>

      <div className={styles.toggleList}>
        <div className={styles.toggleItem}>
          <div>
            <p className={styles.toggleLabel}>Perfil Privado</p>
            <p className={styles.toggleDesc}>Si se activa, solo tus seguidores aprobados podrán ver tu perfil y publicaciones.</p>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${form.perfilPrivado ? styles.toggleOn : ''}`}
            onClick={() => setForm(f => ({ ...f, perfilPrivado: !f.perfilPrivado }))}
          >
            <span className={styles.toggleThumb} />
          </button>
        </div>

        <div className={styles.toggleItem}>
          <div>
            <p className={styles.toggleLabel}>Reseñas Públicas</p>
            <p className={styles.toggleDesc}>Si se desactiva, tus reseñas de anime estarán ocultas de las páginas de las series.</p>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${form.resenasPublicas ? styles.toggleOn : ''}`}
            onClick={() => setForm(f => ({ ...f, resenasPublicas: !f.resenasPublicas }))}
          >
            <span className={styles.toggleThumb} />
          </button>
        </div>

        <div className={styles.toggleItem}>
          <div>
            <p className={styles.toggleLabel}>Listas Públicas</p>
            <p className={styles.toggleDesc}>Permite que otras personas visiten tu biblioteca de animes.</p>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${form.listasPublicas ? styles.toggleOn : ''}`}
            onClick={() => setForm(f => ({ ...f, listasPublicas: !f.listasPublicas }))}
          >
            <span className={styles.toggleThumb} />
          </button>
        </div>
      </div>

      <div style={{ marginTop: '24px' }}>
        <button className={styles.btnSave} onClick={guardar} disabled={guardarMutation.isPending}>
          {guardarMutation.isPending ? 'Guardando...' : 'Guardar Privacidad'}
        </button>
        {msg && <p className={msg.includes('Error') ? styles.msgError : styles.msgExito}>{msg}</p>}
      </div>

      <AjustesBloqueados />
    </section>
  )
}

const AjustesBloqueados = () => {
  const queryClient = useQueryClient()

  const { data: bloqueados = [], isLoading } = useQuery({
    queryKey: ['bloqueados'],
    queryFn: async () => {
      const res = await api.get('/api/usuarios/bloqueados')
      return Array.isArray(res.data) ? res.data : []
    }
  })

  const desbloquearMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/usuarios/${id}/bloquear`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bloqueados'] })
    }
  })

  return (
    <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid var(--color-borde)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <UserX size={18} style={{ color: '#ff4b4b' }} />
        <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-texto)', margin: 0 }}>
          Usuarios Bloqueados
        </h3>
      </div>
      <p style={{ fontSize: '13px', color: 'var(--color-texto-suave)', marginBottom: '16px' }}>
        Los usuarios bloqueados no pueden ver tu perfil, seguirte ni enviarte comentarios.
      </p>

      {isLoading ? (
        <p style={{ fontSize: '13px', color: 'var(--color-texto-muted)' }}>Cargando lista de bloqueados...</p>
      ) : bloqueados.length === 0 ? (
        <p style={{ fontSize: '13px', color: 'var(--color-texto-muted)', fontStyle: 'italic' }}>
          No has bloqueado a ningún usuario.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {bloqueados.map((u: { id: string; username: string; nombreDisplay?: string; avatarUrl?: string }) => (
            <div
              key={u.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                background: 'var(--color-surface-2)',
                borderRadius: '8px',
                border: '1px solid var(--color-borde)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', overflow: 'hidden', background: 'var(--color-surface-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                  {u.avatarUrl ? (
                    <img src={u.avatarUrl} alt={u.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span>{(u.nombreDisplay?.[0] || u.username[0]).toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-texto)' }}>
                    {u.nombreDisplay || u.username}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-texto-muted)' }}>@{u.username}</div>
                </div>
              </div>
              <button
                className={styles.btnDanger}
                style={{ padding: '6px 12px', fontSize: '12px', margin: 0 }}
                onClick={() => desbloquearMutation.mutate(u.id)}
                disabled={desbloquearMutation.isPending}
              >
                Desbloquear
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const AjustesNotificaciones = () => {
  const [notifs, setNotifs] = useState({
    nuevosSeguidores: true,
    menciones: true,
    novedades: false
  })
  const [guardando, setGuardando] = useState(false)
  const [msg, setMsg] = useState('')

  const guardar = () => {
    setGuardando(true)
    setMsg('')
    setTimeout(() => {
      setMsg('Preferencias guardadas exitosamente.')
      setGuardando(false)
      setTimeout(() => setMsg(''), 3000)
    }, 1000)
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Notificaciones por Correo</h2>
      <p style={{ fontSize: '14px', color: 'var(--color-texto-suave)', marginBottom: '16px' }}>
        Elige qué tipo de correos deseas recibir de nosotros.
      </p>

      <div className={styles.toggleList}>
        <div className={styles.toggleItem}>
          <div>
            <p className={styles.toggleLabel}>Nuevos Seguidores</p>
            <p className={styles.toggleDesc}>Recibe un email cuando alguien comience a seguirte.</p>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${notifs.nuevosSeguidores ? styles.toggleOn : ''}`}
            onClick={() => setNotifs(n => ({ ...n, nuevosSeguidores: !n.nuevosSeguidores }))}
          >
            <span className={styles.toggleThumb} />
          </button>
        </div>

        <div className={styles.toggleItem}>
          <div>
            <p className={styles.toggleLabel}>Menciones y Comentarios</p>
            <p className={styles.toggleDesc}>Notificarme cuando alguien responda a mi publicación.</p>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${notifs.menciones ? styles.toggleOn : ''}`}
            onClick={() => setNotifs(n => ({ ...n, menciones: !n.menciones }))}
          >
            <span className={styles.toggleThumb} />
          </button>
        </div>

        <div className={styles.toggleItem}>
          <div>
            <p className={styles.toggleLabel}>Novedades de Nakama</p>
            <p className={styles.toggleDesc}>Boletines ocasionales sobre nuevas características (max 1 al mes).</p>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${notifs.novedades ? styles.toggleOn : ''}`}
            onClick={() => setNotifs(n => ({ ...n, novedades: !n.novedades }))}
          >
            <span className={styles.toggleThumb} />
          </button>
        </div>
      </div>

      <div style={{ marginTop: '24px' }}>
        <button className={styles.btnSave} onClick={guardar} disabled={guardando}>
          {guardando ? 'Guardando...' : 'Guardar Preferencias'}
        </button>
        {msg && <p className={msg.includes('Error') ? styles.msgError : styles.msgExito}>{msg}</p>}
      </div>
    </section>
  )
}

const AjustesApariencia = () => {
  const { theme, toggleTheme } = useTheme()

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Apariencia</h2>
      <p style={{ fontSize: '14px', color: 'var(--color-texto-suave)', marginBottom: '16px' }}>
        Personaliza el aspecto de Nakama en tu dispositivo.
      </p>

      <div className={styles.toggleList}>
        <div className={styles.toggleItem}>
          <div>
            <p className={styles.toggleLabel}>Modo Claro / Oscuro</p>
            <p className={styles.toggleDesc}>Alternar entre el tema claro u oscuro para la interfaz de Nakama.</p>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${theme === 'light' ? styles.toggleOn : ''}`}
            onClick={toggleTheme}
            style={{ width: '56px', position: 'relative' }}
          >
            <div 
              style={{
                position: 'absolute',
                top: '50%',
                left: theme === 'light' ? 'calc(100% - 24px)' : '4px',
                transform: 'translateY(-50%)',
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'left 0.2s ease',
                color: theme === 'light' ? '#e0a300' : '#40444b',
                zIndex: 2,
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
              }}
            >
              {theme === 'light' ? <Sun size={12} strokeWidth={3} /> : <Moon size={12} strokeWidth={3} />}
            </div>
            <span className={styles.toggleThumb} style={{ opacity: 0 }} />
          </button>
        </div>
      </div>
    </section>
  )
}

const AjustesLegal = () => {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Acuerdos y Políticas</h2>
      <p style={{ fontSize: '14px', color: 'var(--color-texto-suave)', marginBottom: '24px' }}>
        A continuación, puedes revisar los términos de servicio y políticas de privacidad que rigen el uso de Nakama.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <a 
          href="/terminos" 
          target="_blank" 
          rel="noopener noreferrer"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', background: 'var(--color-surface-2)', borderRadius: '8px', textDecoration: 'none', color: 'var(--color-texto)', fontWeight: 500, border: '1px solid var(--color-borde)' }}
        >
          📄 Términos y Condiciones de Uso
        </a>
        <a 
          href="/privacidad" 
          target="_blank" 
          rel="noopener noreferrer"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', background: 'var(--color-surface-2)', borderRadius: '8px', textDecoration: 'none', color: 'var(--color-texto)', fontWeight: 500, border: '1px solid var(--color-borde)' }}
        >
          🔒 Política de Privacidad
        </a>
      </div>
    </section>
  )
}
