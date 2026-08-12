import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../../../lib/axios'
import { ArrowLeft, Star, Inbox } from 'lucide-react'
import { Layout } from '../../../components/shared/Layout'
import styles from './EstadisticasPage.module.css'

export const EstadisticasPage: React.FC = () => {
  const { username } = useParams<{ username: string }>()
  const [tipoFiltro, setTipoFiltro] = useState<'todos' | 'anio' | 'mes'>('todos')
  const [anioSeleccionado, setAnioSeleccionado] = useState('2026')
  const [mesSeleccionado, setMesSeleccionado] = useState('2026-08')
  
  const [estadisticas, setEstadisticas] = useState<any>(null)
  const [cargando, setCargando] = useState(true)

  const periodo = tipoFiltro === 'todos' ? 'Todos' : tipoFiltro === 'anio' ? anioSeleccionado : mesSeleccionado

  useEffect(() => {
    const fetchEstadisticas = async () => {
      setCargando(true)
      try {
        const usernameLimpio = username?.replace('@', '')
        const query = periodo && periodo !== 'Todos' ? `?period=${periodo}` : ''
        const res = await api.get(`/api/usuarios/${usernameLimpio}/estadisticas${query}`)
        setEstadisticas(res.data)
      } catch (error: any) {
        setEstadisticas({ errorServer: error.response?.data?.error || error.message })
      } finally {
        setCargando(false)
      }
    }
    fetchEstadisticas()
  }, [username, periodo])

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

      <div className={styles.controlsWrap}>
        <div className={styles.filterTabs}>
          <button className={`${styles.filterTab} ${tipoFiltro === 'todos' ? styles.activeTab : ''}`} onClick={() => setTipoFiltro('todos')}>Todo el tiempo</button>
          <button className={`${styles.filterTab} ${tipoFiltro === 'anio' ? styles.activeTab : ''}`} onClick={() => setTipoFiltro('anio')}>Por Año</button>
          <button className={`${styles.filterTab} ${tipoFiltro === 'mes' ? styles.activeTab : ''}`} onClick={() => setTipoFiltro('mes')}>Por Mes</button>
        </div>
        
        {tipoFiltro === 'anio' && (
          <select className={styles.yearSelect} value={anioSeleccionado} onChange={e => setAnioSeleccionado(e.target.value)}>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>
        )}

        {tipoFiltro === 'mes' && (
          <select className={styles.yearSelect} value={mesSeleccionado} onChange={e => setMesSeleccionado(e.target.value)}>
            <option value="2026-08">Agosto 2026</option>
            <option value="2026-07">Julio 2026</option>
            <option value="2026-06">Junio 2026</option>
            <option value="2026-05">Mayo 2026</option>
            <option value="2026-04">Abril 2026</option>
            <option value="2026-03">Marzo 2026</option>
          </select>
        )}
      </div>

      <div className={styles.grid}>
        {/* Animes Vistos y Episodios */}
        <div className={styles.card} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <h2 className={styles.cardTitle}>Actividad</h2>
          <div style={{ display: 'flex', gap: '2rem', marginTop: 'var(--space-2)' }}>
            <div>
              <p className={styles.statHuge}>{estadisticas.animesVistos}</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-texto-suave)', marginTop: '4px' }}>Completados</p>
            </div>
            <div>
              <p className={styles.statHuge}>{estadisticas.totalEnLista}</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-texto-suave)', marginTop: '4px' }}>Guardados</p>
            </div>
          </div>
        </div>

        {/* Géneros */}
        <div className={styles.card} style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 className={styles.cardTitle}>Tu Género Favorito</h2>
          {estadisticas.generosTop?.length > 0 ? (
            <>
              <div style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <p style={{ fontSize: '2rem', fontWeight: 800, margin: 0, color: 'var(--color-acento)' }}>
                  {estadisticas.generosTop[0].genero}
                </p>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-texto-suave)', marginTop: '4px' }}>
                  Con {estadisticas.generosTop[0].cantidad} animes en tu lista
                </p>
              </div>
              <div className={styles.genreList}>
                {estadisticas.generosTop.slice(1).map((g: any) => (
                  <div key={g.genero} className={styles.genreItem}>
                    <span>{g.genero}</span>
                    <span className={styles.genreCount}>{g.cantidad}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className={styles.emptyState}>
              <Inbox size={24} opacity={0.5} />
              <p>Aún no hay suficientes datos registrados en este período.</p>
            </div>
          )}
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
