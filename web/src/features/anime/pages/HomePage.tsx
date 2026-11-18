import React, { useState, useEffect } from 'react'
import { Trophy } from 'lucide-react'
import { Layout } from '../../../components/shared/Layout'
import { Footer } from '../../../components/shared/Footer'
import { NewsSection } from '../../feed/components/NewsSection'
import { FeaturedCarousel } from '../../anime/components/FeaturedCarousel'
import styles from './HomePage.module.css'
import { useAnimes } from '../../../hooks/useAnimes'
import { prefetchAnimeDetalle, usePrefetchAnimeDetalleOnView } from '../../../hooks/useAnime'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../../hooks/useAuth'
import { BienvenidaBanner } from '../components/BienvenidaBanner'
import { showAuthRequiredToast } from '../../../lib/authToast'
import { animeApi } from '../api'
import { tipoAnimeLabel } from '../../../lib/animeLabels'
const recortarResena = (texto: string, max = 85) => {
  const limpio = texto.replace(/\s+/g, ' ').trim()
  if (limpio.length <= max) return limpio
  const cortado = limpio.slice(0, max)
  const ultimoEspacio = cortado.lastIndexOf(' ')
  return (ultimoEspacio > 0 ? cortado.slice(0, ultimoEspacio) : cortado) + '…'
}

// "Attack on Titan Season 3 Part 2", "My Hero Academia 4" o "Hunter x Hunter (2011)" → misma franquicia
const claveFranquicia = (titulo: string) => {
  const t = titulo.toLowerCase()
  // Se corta en los dos puntos solo si lo de antes es un nombre (no "Re:ZERO")
  const antes = t.split(/[:：]/)[0]
  return (antes.trim().length >= 4 ? antes : t)
    .replace(/\(.*?\)/g, ' ')
    .replace(/\b(season|part|cour|temporada)\s*\d+\b/g, ' ')
    .replace(/\b\d+(st|nd|rd|th)\s+(season|part)\b/g, ' ')
    .replace(/\b(final|movie|ova|ona|specials?)\b/g, ' ')
    .replace(/\s(ii|iii|iv|v|\d)\s*$/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// Una sola entrada por franquicia: la primera, que es la más vista
const unaPorFranquicia = <T extends { titulo: string }>(items: T[]) => {
  const vistas = new Set<string>()
  return items.filter(item => {
    const clave = claveFranquicia(item.titulo) || item.titulo
    if (vistas.has(clave)) return false
    vistas.add(clave)
    return true
  })
}

// Columnas de .animeGrid según los breakpoints de HomePage.module.css
const columnasAnimeGrid = (ancho: number) => {
  if (ancho > 1800) return 8
  if (ancho > 1100) return 6
  if (ancho > 700) return 4
  return 3
}

// Recorta la lista a filas completas para que la cuadrícula no quede con huecos al final
const recortarAFilasCompletas = <T,>(items: T[], ancho: number) => {
  const columnas = columnasAnimeGrid(ancho)
  const maximo = ancho <= 768 ? Math.min(items.length, 9) : items.length
  const completos = Math.floor(maximo / columnas) * columnas
  return items.slice(0, completos || maximo)
}

const getTimeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (minutes < 1) return 'hace un momento'
  if (minutes < 60) return `hace ${minutes}m`
  if (hours < 24) return `hace ${hours}h`
  return `hace ${days}d`
}

export const HomePage: React.FC = () => {
  const { estaAutenticado } = useAuth()
  const [tabActivo] = useState<'hoy' | 'semana' | 'mes'>('hoy')
  const { animes, cargando, error, pagina, setPagina, totalPaginas } = useAnimes()
  const navigate = useNavigate()
  const refForCard = usePrefetchAnimeDetalleOnView(12)
  const animesMostrados = React.useMemo(() => {
    if (tabActivo === 'hoy') return unaPorFranquicia(animes)
    if (tabActivo === 'semana') return [...animes].reverse()
    if (tabActivo === 'mes') {
      const mitad = Math.floor(animes.length / 2)
      return [...animes.slice(mitad), ...animes.slice(0, mitad)]
    }
    return animes
  }, [animes, tabActivo])
  
  const [resenasRecientes, setResenasRecientes] = useState<{ id: string, contenido: string, creadoEn: string, usuario: { username: string, avatarUrl?: string }, anime: { externalId: string, titulo: string, imagenUrl?: string }, calificacion?: number }[]>([])
  const [cargandoResenas, setCargandoResenas] = useState(true)
  const [topRanking, setTopRanking] = useState<{ externalId: string, titulo: string, tipo: string, anio: number, calificacionPromedio: number }[]>([])
  const [cargandoRanking, setCargandoRanking] = useState(true)

  useEffect(() => {
    animeApi.ranking(10)
      .then(res => setTopRanking(res.data))
      .catch(() => {})
      .finally(() => setCargandoRanking(false))

    animeApi.resenasRecientes()
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : []
        const filtradas = data
        setResenasRecientes(filtradas)
      })
      .catch(() => {})
      .finally(() => setCargandoResenas(false))
  }, [])

  return (
    <Layout>

      <BienvenidaBanner />

      {/* 3D CAROUSEL BANNERS */}
      <FeaturedCarousel />

      <section className={styles.bottomGrid}>
          <div className={styles.mainGridContent}>
            
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>¡Lo más visto!</h2>
            </div>


            {/* Anime Grid */}
            {error && (
              <p className={styles.apiError}>⚠ {error}</p>
            )}
            <div className={styles.animeGrid}>
              {cargando
                ? Array.from({ length: 18 }).map((_, i) => (
                    <div key={i} className={`${styles.animeCard} ${styles.skeletonCard}`}>
                      <div className={styles.skeletonPoster} />
                      <div className={styles.cardInfo}>
                        <div className={styles.skeletonText} />
                        <div className={styles.skeletonTextSm} />
                      </div>
                    </div>
                  ))
                : recortarAFilasCompletas(animesMostrados, window.innerWidth).map(anime => (
                    <Link 
                      to={`/anime/${anime.externalId}`} 
                      state={{ initialAnime: anime }} 
                      key={anime.externalId} 
                      className={styles.animeCard}
                      ref={refForCard}
                      data-external-id={anime.externalId}
                      onMouseEnter={() => prefetchAnimeDetalle(anime.externalId)}
                    >
                      <div className={styles.cardPoster}>
                        <img
                          src={anime.imagenUrl ?? '/hero-kimetsu.jpg'}
                          alt={anime.titulo}
                          className={styles.cardPosterImg}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                      <div className={styles.cardInfo}>
                        <p className={styles.cardName}>{anime.titulo}</p>
                          <span className={styles.starYellow}>★</span>
                          <span className={styles.ratingText}>
                            {anime.calificacionPromedio ? Number(anime.calificacionPromedio).toFixed(1) : '—'}
                          </span>
                        </div>
                    </Link>
                  ))
              }
            </div>

            {/* Paginación */}
            {animesMostrados.length > 0 && (
              <div className={styles.pagination}>
                <button
                  className={styles.pageBtn}
                  onClick={() => setPagina(Math.max(1, pagina - 1))}
                  disabled={pagina === 1 || cargando}
                >‹</button>
                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(num => (
                  <button
                    key={num}
                    className={`${styles.pageBtn} ${pagina === num ? styles.pageBtnActive : ''}`}
                    onClick={() => setPagina(num)}
                    disabled={cargando}
                  >{num}</button>
                ))}
                <button
                  className={styles.pageBtn}
                  onClick={() => setPagina(pagina + 1)}
                  disabled={cargando}
                >›</button>
              </div>
            )}



          </div>

          {/* TOP 10 RANKING — full list */}
          <aside className={styles.rankingsSidebar}>
            <h3 className={styles.sidebarTitle}>
              <Trophy className={styles.trophyIcon} size={16} /> Mejor Valorados
            </h3>
            <div className={styles.rankingList}>
              {cargandoRanking ? (
                <p style={{ color: 'var(--color-texto-muted)', fontSize: 'var(--text-sm)', padding: '16px 0', textAlign: 'center' }}>Cargando ranking...</p>
              ) : topRanking.length === 0 ? (
                <p style={{ color: 'var(--color-texto-muted)', fontSize: 'var(--text-sm)', padding: '16px 0', textAlign: 'center' }}>No se pudo cargar el ranking.</p>
              ) : topRanking.map((anime, index) => (
                <div role="button" tabIndex={0} 
                  key={anime.externalId} 
                  className={styles.rankingItem}
                  onClick={() => navigate(`/anime/${anime.externalId}`)}
                  onMouseEnter={() => prefetchAnimeDetalle(String(anime.externalId))}
                >
                  <span className={`${styles.rankNumber} ${index === 0 ? styles.rank1 : index === 1 ? styles.rank2 : index === 2 ? styles.rank3 : ''}`}>{String(index + 1)}</span>
                  <div className={styles.rankDetails}>
                    <p className={styles.rankName}>{anime.titulo}</p>
                    <p className={styles.rankGenre}>{[tipoAnimeLabel(anime.tipo), anime.anio].filter(Boolean).join(' · ')}</p>
                  </div>
                  <span className={styles.rankScore}>
                    <span className={styles.starYellow}>★</span> {Number(anime.calificacionPromedio).toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
            <Link to="/ranking" className={styles.rankingViewMore} style={{ marginTop: 8 }}>Ver ranking completo</Link>
          </aside>

        {/* RESEÑAS RECIENTES */}
        <section className={styles.resenasSection} style={{ marginTop: '8px' }}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              Actividad de la Comunidad
            </h2>
            <Link
              to="/feed"
              className={styles.rankingViewMore}
              onClick={(e) => {
                if (!estaAutenticado) {
                  e.preventDefault()
                  showAuthRequiredToast()
                  navigate('/auth', {
                    state: { message: 'Debes Iniciar Sesión para acceder a esta función', from: '/feed' },
                  })
                }
              }}
            >
              Ver todas
            </Link>
          </div>
          <div className={styles.resenasGrid}>
            {cargandoResenas ? (
              <p style={{ color: 'var(--color-texto-muted)', fontSize: 'var(--text-sm)' }}>Cargando reseñas...</p>
            ) : resenasRecientes.length === 0 ? (
              <p style={{ color: 'var(--color-texto-muted)', fontSize: 'var(--text-sm)' }}>No hay reseñas aún.</p>
            ) : (
              (window.innerWidth <= 768 ? resenasRecientes.slice(0, 3) : resenasRecientes.slice(0, 6)).map(r => (
                <article 
                  key={r.id} 
                  className={styles.resenaCard} 
                  onClick={() => navigate(`/anime/${r.anime.externalId}#resenas`)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className={styles.resenaContent}>
                    <div className={styles.resenaHeader}>
                      <Link to={`/perfil/${r.usuario.username}`} className={styles.resenaAvatar} style={{ textDecoration: 'none' }} onClick={(e) => e.stopPropagation()}>
                        {r.usuario.avatarUrl ? <img src={r.usuario.avatarUrl} alt="" loading="lazy" decoding="async" style={{width:'100%', height:'100%', objectFit:'cover', borderRadius:'50%'}} /> : r.usuario.username.charAt(0).toUpperCase()}
                      </Link>
                      <div className={styles.resenaUserInfo}>
                        <Link to={`/perfil/${r.usuario.username}`} className={styles.resenaUsuario} style={{ textDecoration: 'none' }} onClick={(e) => e.stopPropagation()}>{r.usuario.username}</Link>
                        <Link to={`/anime/${r.anime.externalId}`} className={styles.resenaAnime} style={{ textDecoration: 'none' }} onClick={(e) => e.stopPropagation()}>{r.anime.titulo}</Link>
                      </div>
                    </div>
                    <div className={styles.resenaStarsTop}>
                      <span style={{ color: '#ffa41b', fontSize: '12px', letterSpacing: '1px' }}>
                        {'★'.repeat(Math.round(((r.calificacion ?? 0) / 10) * 5))}{'☆'.repeat(5 - Math.round(((r.calificacion ?? 0) / 10) * 5))}
                      </span>
                    </div>
                    <p className={styles.resenaTexto}>{recortarResena(r.contenido)}</p>
                    <span className={styles.resenaHace}>{getTimeAgo(r.creadoEn)}</span>
                  </div>
                  {r.anime?.imagenUrl && (
                    <Link to={`/anime/${r.anime.externalId}`} className={styles.resenaPoster} onClick={(e) => e.stopPropagation()}>
                      <img src={r.anime.imagenUrl} alt={r.anime.titulo} loading="lazy" decoding="async" />
                    </Link>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      </section>



      {/* NOTICIAS */}
        <NewsSection />
        <Footer />
    </Layout>
  )
}
