import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { Search } from 'lucide-react'
import styles from './NoEncontrado.module.css'

interface NoEncontradoProps {
  /** Título principal, p. ej. "Este anime no existe" */
  titulo?: string
  /** Texto de apoyo bajo el título */
  mensaje?: string
}

/** Estado "no encontrado" para rutas inexistentes y fichas (anime, perfil, comunidad…) que no existen */
export const NoEncontrado: React.FC<NoEncontradoProps> = ({
  titulo = 'Esta página no existe',
  mensaje = 'Puede que el enlace esté roto o que la página se haya movido. Prueba a buscar lo que querías ver.',
}) => {
  const navigate = useNavigate()
  const [busqueda, setBusqueda] = useState('')

  const buscar = (e: React.FormEvent) => {
    e.preventDefault()
    const q = busqueda.trim()
    if (q.length >= 2) navigate(`/buscar?q=${encodeURIComponent(q)}`)
  }

  return (
    <section className={styles.wrap} aria-labelledby="no-encontrado-titulo">
      <Helmet>
        <title>{`${titulo} | Nakama`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className={styles.codigo} aria-hidden="true">
        <span>4</span>
        <img src="/nakama-cat.png" alt="" className={styles.gato} />
        <span>4</span>
      </div>

      <h1 id="no-encontrado-titulo" className={styles.titulo}>{titulo}</h1>
      <p className={styles.mensaje}>{mensaje}</p>

      <form className={styles.buscador} onSubmit={buscar} role="search">
        <Search size={18} className={styles.buscadorIcono} aria-hidden="true" />
        <input
          type="search"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
          placeholder="Busca un anime, usuario o lista…"
          aria-label="Buscar en Nakama"
          className={styles.buscadorInput}
        />
        <button type="submit" className={styles.buscadorBtn} disabled={busqueda.trim().length < 2}>
          Buscar
        </button>
      </form>

      <div className={styles.acciones}>
        <Link to="/" className={styles.btnPrimario}>Ir a la portada</Link>
        <Link to="/descubrir" className={styles.btnSecundario}>Descubrir anime</Link>
      </div>
    </section>
  )
}
