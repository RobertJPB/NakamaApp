import React, { useState, useEffect } from 'react'
import { Trophy, MessageCircle, Sparkles, Users } from 'lucide-react'
import { Layout } from '../../../components/shared/Layout'
import { NewsSection } from '../../feed/components/NewsSection'
import { FeaturedCarousel } from '../../anime/components/FeaturedCarousel'
import styles from './HomePage.module.css'
import { useAnimes } from '../../../hooks/useAnimes'
import { prefetchAnimeDetalle, usePrefetchAnimeDetalleOnView } from '../../../hooks/useAnime'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../../../lib/axios'
import { tipoAnimeLabel } from '../../../lib/animeLabels'
import { useComunidades } from '../../../hooks/useComunidad'

const recortarResena = (texto: string, max = 85) => {
  const limpio = texto.replace(/\s+/g, ' ').trim()
  if (limpio.length <= max) return limpio
  const cortado = limpio.slice(0, max)
  const ultimoEspacio = cortado.lastIndexOf(' ')
  return (ultimoEspacio > 0 ? cortado.slice(0, ultimoEspacio) : cortado) + '…'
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
  const [tabActivo, setTabActivo] = useState<'hoy' | 'semana' | 'mes'>('hoy')
  const { animes, cargando, error, pagina, setPagina, totalPaginas } = useAnimes()
  const navigate = useNavigate()
  const refForCard = usePrefetchAnimeDetalleOnView(12)
  const { comunidades } = useComunidades()
  
  const animesMostrados = React.useMemo(() => {
    if (tabActivo === 'hoy') return animes
    if (tabActivo === 'semana') return [...animes].reverse()
    if (tabActivo === 'mes') {
      const mitad = Math.floor(animes.length / 2)
      return [...animes.slice(mitad), ...animes.slice(0, mitad)]
    }
    return animes
  }, [animes, tabActivo])
  
  const [resenasRecientes, setResenasRecientes] = useState<any[]>([])
  const [cargandoResenas, setCargandoResenas] = useState(true)
  const [topRanking, setTopRanking] = useState<any[]>([])
  const [cargandoRanking, setCargandoRanking] = useState(true)

  useEffect(() => {
    api.get('/api/ranking', { params: { limit: 10 } })
      .then(res => setTopRanking(res.data))
      .catch(err => console.error('Error al cargar ranking:', err))
      .finally(() => setCargandoRanking(false))

    api.get('/api/resenas/recientes')
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : []
        const filtradas = data
        setResenasRecientes(filtradas)
      })
      .catch(err => console.error('Error al cargar reseñas recientes:', err))
      .finally(() => setCargandoResenas(false))
  }, [])

  return (
    <Layout>

      {/* 3D CAROUSEL BANNERS */}
      <FeaturedCarousel />

      <section className={styles.bottomGrid}>
          <div className={styles.mainGridContent}>
            
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>¡Popular esta semana!</h2>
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
                : (window.innerWidth <= 768 ? animesMostrados.slice(0, 9) : animesMostrados).map(anime => (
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
                <div 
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
        <section className={styles.resenasSection} style={{ marginTop: '48px' }}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              <Sparkles size={18} style={{ marginRight: 8, verticalAlign: 'middle', color: '#ffc107' }} />
              Actividad de la Comunidad
            </h2>
            <Link to="/feed" className={styles.rankingViewMore}>Ver todas</Link>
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
                      <span style={{ color: '#ffc107', fontSize: '12px', letterSpacing: '1px' }}>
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

      {/* COMUNIDADES (Restauradas) */}
      {comunidades && comunidades.length > 0 && (
        <section className={styles.resenasSection} style={{ marginTop: '48px', padding: '0 20px', maxWidth: '1400px', margin: '48px auto 0 auto' }}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              <Users size={18} style={{ marginRight: 8, verticalAlign: 'middle', color: '#ffc107' }} />
              Comunidades Destacadas
            </h2>
            <Link to="/comunidades" className={styles.rankingViewMore}>Explorar todas</Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginTop: '20px' }}>
            {comunidades.slice(0, 4).map((c: any) => (
              <Link key={c.id} to={`/comunidades/${c.id}`} style={{ textDecoration: 'none', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: 'transform 0.2s', border: '1px solid rgba(255,255,255,0.05)' }} onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-4px)')} onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}>
                <div style={{ height: '80px', background: 'var(--color-bg-tertiary)', position: 'relative' }}>
                  {c.bannerUrl && <img src={c.bannerUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)' }} />
                </div>
                <div style={{ padding: '16px', position: 'relative', marginTop: '-30px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <h3 style={{ margin: 0, color: 'var(--color-texto-main)', fontSize: '16px', fontWeight: 600, textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>{c.nombre}</h3>
                  <p style={{ margin: 0, color: 'var(--color-texto-muted)', fontSize: '13px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {c.descripcion || 'Sin descripción'}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-texto-suave)', fontSize: '12px', marginTop: 'auto', paddingTop: '8px' }}>
                    <Users size={12} /> {c.totalMiembros} miembros
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* NOTICIAS */}
        <NewsSection />
    </Layout>
  )
}
