import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../../../lib/axios'
import { ArrowLeft } from 'lucide-react'
import styles from './EstadisticasPage.module.css'

export const EstadisticasPage: React.FC = () => {
  const { username } = useParams<{ username: string }>()
  const [estadisticas, setEstadisticas] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [anio, setAnio] = useState<string>(new Date().getFullYear().toString())

  useEffect(() => {
    const fetchEstadisticas = async () => {
      setCargando(true)
      try {
        const usernameLimpio = username?.startsWith('@') ? username.substring(1) : username
        const query = anio === 'all' ? '' : `?year=${anio}`
        const res = await api.get(`/api/usuarios/${usernameLimpio}/estadisticas${query}`)
        setEstadisticas(res.data)
      } catch (error: any) {
        console.error('Error cargando estadísticas', error)
        setEstadisticas({ errorServer: error.response?.data?.error || error.message || 'Error desconocido' })
      } finally {
        setCargando(false)
      }
    }
    fetchEstadisticas()
  }, [username, anio])

  if (cargando && !estadisticas) {
    return <div className={styles.loading}>Cargando estadísticas...</div>
  }

  if (!estadisticas || estadisticas.errorServer) {
    return (
      <div className={styles.loading}>
        <p>Error al cargar estadísticas.</p>
        {estadisticas?.errorServer && (
          <p style={{ color: 'var(--color-danger)', fontSize: '1rem', marginTop: '1rem' }}>
            Detalle: {estadisticas.errorServer}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.bgCircle1} />
      <div className={styles.bgCircle2} />

      <Link to={`/perfil/${username}`} className={styles.backBtn}>
        <ArrowLeft size={20} /> Volver al Perfil
      </Link>

      <div className={styles.header}>
        <h1 className={styles.title}>Estadísticas</h1>
        <p className={styles.subtitle}>Estadísticas de tu perfil</p>
      </div>

      <div className={styles.controls}>
        <select 
          className={styles.yearSelect} 
          value={anio} 
          onChange={(e) => setAnio(e.target.value)}
        >
          <option value="all">De Todos los Tiempos</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
          <option value="2024">2024</option>
        </select>
      </div>

      <div className={styles.grid}>
        {/* Total Vistos */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Animes Completados</h2>
          <p className={styles.statHuge}>{estadisticas.totalVistos}</p>
        </div>

        {/* Géneros Favoritos */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Tus Géneros Top</h2>
          <div className={styles.genreList}>
            {estadisticas.generosFavoritos?.length > 0 ? (
              estadisticas.generosFavoritos.map((g: any, i: number) => (
                <div key={i} className={styles.genreItem}>
                  <span>#{i + 1} {g.nombre}</span>
                  <span className={styles.genreCount}>{g.count}</span>
                </div>
              ))
            ) : (
              <p>No hay suficientes datos.</p>
            )}
          </div>
        </div>

        {/* Mejores Puntuados */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Top Valorados</h2>
          <div className={styles.animeList}>
            {estadisticas.mejoresPuntuados?.length > 0 ? (
              estadisticas.mejoresPuntuados.map((res: any, i: number) => (
                <div key={res.id} className={styles.animeItem}>
                  <img src={res.anime.imagenUrl} alt={res.anime.titulo} className={styles.animeThumb} />
                  <div className={styles.animeInfo}>
                    <p className={styles.animeTitle}>{res.anime.titulo}</p>
                    <span className={styles.animeScore}>★ {res.calificacion}</span>
                  </div>
                </div>
              ))
            ) : (
              <p>No has valorado animes en este período.</p>
            )}
          </div>
        </div>

        {/* Peores Puntuados */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Peor Valorados</h2>
          <div className={styles.animeList}>
            {estadisticas.peoresPuntuados?.length > 0 ? (
              estadisticas.peoresPuntuados.map((res: any, i: number) => (
                <div key={res.id} className={styles.animeItem}>
                  <img src={res.anime.imagenUrl} alt={res.anime.titulo} className={styles.animeThumb} />
                  <div className={styles.animeInfo}>
                    <p className={styles.animeTitle}>{res.anime.titulo}</p>
                    <span className={styles.animeScore}>★ {res.calificacion}</span>
                  </div>
                </div>
              ))
            ) : (
              <p>No has valorado animes en este período.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
