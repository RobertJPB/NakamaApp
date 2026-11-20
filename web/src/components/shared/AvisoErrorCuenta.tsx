import React from 'react'
import { AlertTriangle } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import styles from './AvisoErrorCuenta.module.css'

/**
 * Aviso cuando hay sesión iniciada pero la API no ha podido devolver la cuenta
 * (servidor caído, error 500…). Sustituye al antiguo usuario "de relleno" que la web
 * se inventaba a partir del email y que llevaba a un perfil inexistente.
 */
export const AvisoErrorCuenta: React.FC = () => {
  const errorCuenta = useAuthStore(s => s.errorCuenta)
  const signOut = useAuthStore(s => s.signOut)

  if (!errorCuenta) return null

  return (
    <div className={styles.aviso} role="alert">
      <AlertTriangle size={18} className={styles.icono} aria-hidden />
      <p className={styles.texto}>
        <strong>No hemos podido cargar tu cuenta.</strong> Suele ser un problema temporal del servidor.
      </p>
      <div className={styles.acciones}>
        <button type="button" className={styles.reintentar} onClick={() => window.location.reload()}>
          Reintentar
        </button>
        <button type="button" className={styles.salir} onClick={() => { void signOut() }}>
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}
