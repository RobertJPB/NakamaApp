import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import styles from './CookieConsent.module.css'
import { Info } from 'lucide-react'

export const CookieConsent: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const consent = localStorage.getItem('nakama_cookie_consent')
    if (!consent) {
      setIsVisible(true)
    }
  }, [])

  const handleAccept = () => {
    localStorage.setItem('nakama_cookie_consent', 'accepted')
    setIsVisible(false)
  }

  const handleDecline = () => {
    localStorage.setItem('nakama_cookie_consent', 'declined')
    setIsVisible(false)
  }

  if (!isVisible) return null

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <Info size={24} className={styles.icon} />
          <h2 className={styles.title}>Consentimiento de Cookies</h2>
        </div>
        <p className={styles.text}>
          Utilizamos cookies para mejorar su experiencia en nuestra plataforma, analizar el tráfico y personalizar el contenido. 
          Al hacer clic en "Aceptar", acepta nuestro uso de cookies. Puede leer más sobre cómo las utilizamos en nuestra <Link to="/cookies" className={styles.link}>Política de Cookies</Link> y <Link to="/privacidad" className={styles.link}>Política de Privacidad</Link>.
        </p>
        <div className={styles.buttons}>
          <button onClick={handleDecline} className={styles.declineBtn}>Rechazar</button>
          <button onClick={handleAccept} className={styles.acceptBtn}>Aceptar</button>
        </div>
      </div>
    </div>
  )
}
