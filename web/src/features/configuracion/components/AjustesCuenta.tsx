import React, { useState } from 'react'
import { AlertTriangle, Lock, Download } from 'lucide-react'
import { configuracionApi } from '../api'
import { supabase } from '../../../lib/supabase'
import styles from '../pages/AjustesPage.module.css'

export const AjustesCuenta = ({ correo }: { correo: string }) => {
  const [enviando, setEnviando] = useState(false)
  const [mensajePass, setMensajePass] = useState('')
  const [exportando, setExportando] = useState(false)
  const [mensajeExport, setMensajeExport] = useState('')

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

  const handleExportData = async () => {
    setExportando(true)
    setMensajeExport('')
    try {
      const response = await configuracionApi.exportarDatos()
      const blob = new Blob([response.data], { type: 'application/json' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `nakama-datos-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
      setMensajeExport('Datos exportados y descargados correctamente.')
    } catch {
      setMensajeExport('Ocurrió un error al exportar tus datos. Por favor, intenta más tarde.')
    } finally {
      setExportando(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (window.confirm('¿Estás SEGURO de que deseas eliminar tu cuenta permanentemente? Esta acción no se puede deshacer.')) {
      try {
        await configuracionApi.eliminarCuenta()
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
        <h2 className={styles.sectionTitle}>Descarga de Datos (RGPD)</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ fontSize: '14px', color: 'var(--color-texto-suave)' }}>
            Puedes descargar una copia de todos tus datos personales guardados en Nakama (perfil, biblioteca, listas y reseñas) en formato JSON.
          </p>
          <button className={styles.btnSave} onClick={handleExportData} disabled={exportando}>
            <Download size={16} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'text-bottom' }} />
            {exportando ? 'Exportando datos...' : 'Exportar Mis Datos'}
          </button>
          {mensajeExport && (
            <p className={!mensajeExport.includes('Error') ? styles.msgExito : styles.msgError}>
              {mensajeExport}
            </p>
          )}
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
