import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../../../lib/axios'
import { ArrowLeft, Star, Inbox } from 'lucide-react'
import { Layout } from '../../../components/shared/Layout'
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
        const usernameLimpio = username?.replace('@', '')
        const query = anio && anio !== 'Todos' ? `?year=${anio}` : ''
        const res = await api.get(`/api/usuarios/${usernameLimpio}/estadisticas${query}`)
        setEstadisticas(res.data)
      } catch (error: any) {
        setEstadisticas({ errorServer: error.response?.data?.error || error.message })
      } finally {
        setCargando(false)
      }
    }
    fetchEstadisticas()
  }, [username, anio])

  if (cargando && !estadisticas) {
    return (
      <Layout>
        <div className={styles.container}>
          <Link to={`/perfil/${username}`} className={styles.backBtn}>
            <ArrowLeft size={20} /> Volver al Perfil
          </Link>
          <div className={styles.header}>
            <h1 className={styles.title}>Estadísticas</h1>
            <p className={styles.subtitle}>Cargando...</p>
          </div>
          <div className={styles.grid}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={styles.card} style={{ minHeight: '200px', animation: 'pulse 1.5s infinite ease-in-out', backgroundColor: 'var(--color-surface-2)' }} />
            ))}
          </div>
        </div>
      </Layout>
    )
  }

  if (!estadisticas || estadisticas.errorServer) {
    return (
      <Layout>
        <div className={styles.loading}>
          <p>Error al cargar estadísticas.</p>
          {estadisticas?.errorServer && (
            <p style={{ color: 'var(--color-danger)', fontSize: '1rem', marginTop: '1rem' }}>
              Detalle: {estadisticas.errorServer}
            </p>
          )}
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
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
          <option value="Todos">Todos los años</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
          <option value="2024">2024</option>
        </select>
      </div>

      <div className={styles.grid}>
        {/* Animes Vistos */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Animes Completados</h2>
          <p className={styles.statHuge}>{estadisticas.animesVistos}</p>
        </div>

        {/* Géneros */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Tus Géneros Top</h2>
          <div className={styles.genreList}>
            {estadisticas.generosTop?.length > 0 ? (
              estadisticas.generosTop.map((g: any, i: number) => (
                <div key={g.genero} className={styles.genreItem}>
                  <span>{g.genero}</span>
                  <span className={styles.genreCount}>{g.cantidad}</span>
                </div>
              ))
            ) : (
              <div className={styles.emptyState}>
                <Inbox size={24} opacity={0.5} />
                <p>Aún no hay suficientes datos registrados en este período.</p>
              </div>
            )}
          </div>
        </div>

        {/* Mejores Puntuados */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Top Valorados</h2>
          <div className={styles.animeList}>
            {estadisticas.mejoresPuntuados?.length > 0 ? (
              estadisticas.mejoresPuntuados.map((res: any) => (
                <Link to={`/anime/${res.anime.externalId}`} key={res.id} className={styles.animeItem} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <img src={res.anime.imagenUrl} alt={res.anime.titulo} className={styles.animeThumb} />
                  <div className={styles.animeInfo}>
                    <p className={styles.animeTitle}>{res.anime.titulo}</p>
                    <span className={styles.animeScore}>
                      <Star className={styles.starYellow} size={13} fill="currentColor" />
                      {Number(res.calificacion).toFixed(1)}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className={styles.emptyState}>
                <Inbox size={24} opacity={0.5} />
                <p>No se encontraron animes valorados en este lapso de tiempo.</p>
              </div>
            )}
          </div>
        </div>

        {/* Peores Puntuados */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Peor Valorados</h2>
          <div className={styles.animeList}>
            {estadisticas.peoresPuntuados?.length > 0 ? (
              estadisticas.peoresPuntuados.map((res: any) => (
                <Link to={`/anime/${res.anime.externalId}`} key={res.id} className={styles.animeItem} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <img src={res.anime.imagenUrl} alt={res.anime.titulo} className={styles.animeThumb} />
                  <div className={styles.animeInfo}>
                    <p className={styles.animeTitle}>{res.anime.titulo}</p>
                    <span className={styles.animeScore}>
                      <Star className={styles.starYellow} size={13} fill="currentColor" />
                      {Number(res.calificacion).toFixed(1)}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className={styles.emptyState}>
                <Inbox size={24} opacity={0.5} />
                <p>No se encontraron animes valorados en este lapso de tiempo.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </Layout>
  )
}
