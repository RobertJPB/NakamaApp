import React, { useState, useEffect } from 'react'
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
          <Info size={16} className={styles.icon} />
          <span className={styles.title}>Cookies</span>
        </div>
        <p className={styles.text}>
          Usamos cookies para mejorar tu experiencia.{' '}
          <a href="/cookies" className={styles.link}>Política de Cookies</a>
          {' '}y{' '}
          <a href="/privacidad" className={styles.link}>Privacidad</a>.
        </p>
        <div className={styles.buttons}>
          <button onClick={handleDecline} className={styles.declineBtn}>Rechazar</button>
          <button onClick={handleAccept} className={styles.acceptBtn}>Aceptar</button>
        </div>
      </div>
    </div>
  )
}
