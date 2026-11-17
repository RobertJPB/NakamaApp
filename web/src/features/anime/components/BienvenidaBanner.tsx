import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useAuth } from '../../../hooks/useAuth'
import { isNativePlatform } from '../../../lib/capacitor'
import styles from './BienvenidaBanner.module.css'

const CLAVE_CERRADA = 'nakama-bienvenida-cerrada'

const leerCerrada = () => {
  try { return localStorage.getItem(CLAVE_CERRADA) === '1' } catch { return false }
}

/** Franja de bienvenida en la portada para quien entra sin cuenta (solo web; la app tiene su propia bienvenida) */
export const BienvenidaBanner: React.FC = () => {
  const { estaAutenticado, cargando } = useAuth()
  const [cerrada, setCerrada] = useState(leerCerrada)

  if (estaAutenticado || cargando || cerrada || isNativePlatform()) return null

  const cerrar = () => {
    setCerrada(true)
    try { localStorage.setItem(CLAVE_CERRADA, '1') } catch { /* sin almacenamiento: solo se oculta ahora */ }
  }

  return (
    <section className={styles.banner} aria-labelledby="bienvenida-titulo">
      <img src="/nakama-cat.png" alt="" className={styles.gato} />
      <div className={styles.texto}>
        <h2 id="bienvenida-titulo" className={styles.titulo}>
          Lleva la cuenta de tus animes y compártelos con tus <span>nakamas</span>
        </h2>
        <p className={styles.sub}>Guarda lo que ves, puntúa, escribe reseñas y crea listas.</p>
      </div>
      <div className={styles.acciones}>
        <Link to="/auth?modo=registro" className={styles.primario}>Crear cuenta</Link>
        <Link to="/auth" className={styles.secundario}>Entrar</Link>
      </div>
      <button type="button" className={styles.cerrar} onClick={cerrar} aria-label="Cerrar bienvenida">
        <X size={18} />
      </button>
    </section>
  )
}
