import React, { useState, useEffect } from 'react'
import styles from './CookieConsent.module.css'
import { Info } from 'lucide-react'

// Solo mostrar el aviso en el inicio
const ALLOWED_PAGES = ['/']

export const CookieConsent: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const path = window.location.pathname
    const isAllowed = ALLOWED_PAGES.some(p => path === p)
    if (!isAllowed) return

    try {
      const consent = localStorage.getItem('nakama_cookie_consent')
      if (!consent) {
        setIsVisible(true)
      }
    } catch (e) {
      console.warn('Error reading cookie consent', e)
    }
  }, [])

  const handleAccept = () => {
    try { localStorage.setItem('nakama_cookie_consent', 'accepted') } catch (e) { console.warn(e) }
    setIsVisible(false)
  }

  const handleDecline = () => {
    try { localStorage.setItem('nakama_cookie_consent', 'declined') } catch (e) { console.warn(e) }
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
