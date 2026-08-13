import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../../../lib/axios'
import { ArrowLeft, ChevronRight, Share2 } from 'lucide-react'
import { Layout } from '../../../components/shared/Layout'
import styles from './EstadisticasPage.module.css'

export const EstadisticasPage: React.FC = () => {
  const { username } = useParams<{ username: string }>()
  const [tipoFiltro, setTipoFiltro] = useState<'todos' | 'anio' | 'mes'>('todos')
  const [anioSeleccionado, setAnioSeleccionado] = useState('2026')
  const [mesSeleccionado, setMesSeleccionado] = useState('2026-08')
  
  const [estadisticas, setEstadisticas] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [fallbackGenero, setFallbackGenero] = useState<string | null>(null)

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

  useEffect(() => {
    if (estadisticas && !estadisticas.generosTop?.length) {
      const topAnime = estadisticas.mejoresPuntuados?.[0]?.anime;
      if (topAnime?.externalId) {
        fetch(`https://kitsu.io/api/edge/anime/${topAnime.externalId}/genres`)
          .then(res => res.json())
          .then(data => {
            const firstCat = data?.data?.[0]?.attributes?.name;
            if (firstCat) setFallbackGenero(firstCat);
          })
          .catch(() => {});
      }
    } else {
      setFallbackGenero(null);
    }
  }, [estadisticas]);

  if (cargando && !estadisticas) {
    return (
      <Layout>
        <div className={styles.container}>
          <div className={styles.topBar}>
            <Link to={`/perfil/${username}`} className={styles.backBtn}>
              <ArrowLeft size={24} />
            </Link>
            <span className={styles.topBarTitle}>Estadísticas de reproducción</span>
            <div style={{ width: 24 }} />
          </div>
          <div className={styles.statsGrid}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={styles.spotifyCard} style={{ minHeight: '200px', animation: 'pulse 1.5s infinite ease-in-out', backgroundColor: '#1a1a1a' }} />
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
            <p style={{ color: '#ff4b4b', fontSize: '1rem', marginTop: '1rem' }}>
              Detalle: {estadisticas.errorServer}
            </p>
          )}
        </div>
      </Layout>
    )
  }

  const primerGenero = estadisticas.generosTop?.[0]?.genero || fallbackGenero
  const mejorPuntuado = estadisticas.mejoresPuntuados?.[0]
  const peorPuntuado = estadisticas.peoresPuntuados?.[0]

  return (
    <Layout>
      <div className={styles.container}>
        <div className={styles.topBar}>
          <Link to={`/perfil/${username}`} className={styles.backBtn}>
            <ArrowLeft size={24} />
          </Link>
          <span className={styles.topBarTitle}>Estadísticas de reproducción</span>
          <div style={{ width: 24 }} />
        </div>

        <div className={styles.headerSection}>
          <div className={styles.headerRow}>
            <div className={styles.titleWrap}>
              <h1 className={styles.mainTitle}>Estadísticas</h1>
            </div>
          </div>
          
          <div className={styles.timeFilterWrap}>
            <div className={styles.timeFilterButton}>
              <select 
                className={styles.timeFilterSelect} 
                value={tipoFiltro} 
                onChange={e => setTipoFiltro(e.target.value as any)}
              >
                <option value="todos">Todo el tiempo</option>
                <option value="anio">Este año</option>
                <option value="mes">Este mes</option>
              </select>
            </div>

            {(tipoFiltro === 'anio' || tipoFiltro === 'mes') && (
              <div className={styles.timeFilterButton}>
                <select 
                  className={styles.timeFilterSelect}
                  value={tipoFiltro === 'anio' ? anioSeleccionado : mesSeleccionado}
                  onChange={e => tipoFiltro === 'anio' ? setAnioSeleccionado(e.target.value) : setMesSeleccionado(e.target.value)}
                >
                  {tipoFiltro === 'anio' ? (
                    <>
                      <option value="2026">2026</option>
                      <option value="2025">2025</option>
                      <option value="2024">2024</option>
                    </>
                  ) : (
                    <>
                      <option value="2026-08">Agosto 2026</option>
                      <option value="2026-07">Julio 2026</option>
                      <option value="2026-06">Junio 2026</option>
                      <option value="2026-05">Mayo 2026</option>
                      <option value="2026-04">Abril 2026</option>
                      <option value="2026-03">Marzo 2026</option>
                    </>
                  )}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className={styles.bentoGrid}>
          {/* Favorito (2x2) */}
          <div className={`${styles.bentoCard} ${styles.cardFavorito}`}>
            <div className={styles.cardHeader}>
              <span>Anime favorito</span>
              <ChevronRight size={16} />
            </div>
            {mejorPuntuado ? (
              <>
                <div className={styles.cardValueMedium}>
                  {mejorPuntuado.anime.titulo}
                </div>
                <img src={mejorPuntuado.anime.imagenUrl} className={styles.cardImageSquare} alt={mejorPuntuado.anime.titulo} />
              </>
            ) : (
              <div className={styles.cardEmptyStateSquare}></div>
            )}
          </div>

          {/* Vistos (1x1 o 2x1) */}
          <div className={`${styles.bentoCard} ${styles.cardVistos}`}>
            <div className={styles.cardHeader}>
              <span>Animes vistos</span>
              <ChevronRight size={16} />
            </div>
            <div className={styles.cardValue}>{estadisticas.animesVistos || 0}</div>
          </div>

          {/* Guardados (1x1 o 2x1) */}
          <div className={`${styles.bentoCard} ${styles.cardGuardados}`}>
            <div className={styles.cardHeader}>
              <span>En biblioteca</span>
              <ChevronRight size={16} />
            </div>
            <div className={styles.cardValue}>{estadisticas.totalEnLista || 0}</div>
          </div>

          {/* Género Favorito (2x1) */}
          <div className={`${styles.bentoCard} ${styles.cardGenero}`}>
            <div className={styles.cardHeader}>
              <span>Género Favorito</span>
              <ChevronRight size={16} />
            </div>
            <div className={styles.cardValueMedium} style={{ fontSize: '1.8rem', color: 'var(--color-acento)' }}>
              {primerGenero || 'Desconocido'}
            </div>
          </div>

          {/* Menos Favorito (2x1) */}
          <div className={`${styles.bentoCard} ${styles.cardMenosFavorito}`}>
            <div className={styles.cardHeader}>
              <span>Menos favorito</span>
              <ChevronRight size={16} />
            </div>
            {peorPuntuado ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: '100%' }}>
                <div className={styles.cardValueMedium} style={{ margin: 0, maxWidth: '60%' }}>
                  {peorPuntuado.anime.titulo}
                </div>
                <img src={peorPuntuado.anime.imagenUrl} className={styles.cardImageCircle} alt={peorPuntuado.anime.titulo} />
              </div>
            ) : (
              <div className={styles.cardEmptyStateCircle}></div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
