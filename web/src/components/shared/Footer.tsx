import React from 'react'
import { Link } from 'react-router-dom'
import styles from './Footer.module.css'

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className={styles.footer}>
      <div className={styles.content}>
        <div className={styles.topSection}>
          <div className={styles.brand}>
            <h3>Nakama</h3>
            <p>Tu plataforma social de anime, manga y más.</p>
          </div>
          <div className={styles.linksSection}>
            <div className={styles.linkGroup}>
              <h4>Legal y Soporte</h4>
              <Link to="/terminos">Términos y Condiciones</Link>
              <Link to="/privacidad">Política de Privacidad</Link>
              <Link to="/cookies">Política de Cookies</Link>
              <Link to="/reembolso">Política de Reembolso</Link>
              <Link to="/soporte">Centro de Ayuda y Soporte</Link>
            </div>
            <div className={styles.linkGroup}>
              <h4>Comunidad</h4>
              <Link to="/comunidades">Comunidades</Link>
              <Link to="/premium">Nakama Plus</Link>
            </div>
          </div>
        </div>
        <div className={styles.bottomSection}>
          <p>&copy; {currentYear} Nakama. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  )
}
