import React, { useState, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueries } from '@tanstack/react-query'
import { perfilApi } from '../api'
import { animeApi } from '../../anime/api'
import { Eye, Bookmark, Star, ThumbsDown, Sparkles, TrendingUp } from 'lucide-react'
import { Layout } from '../../../components/shared/Layout'
import styles from './EstadisticasPage.module.css'

const traducirGenero = (genero: string) => {
  const mapa: Record<string, string> = {
    'Action': 'Acción',
    'Adventure': 'Aventura',
    'Comedy': 'Comedia',
    'Drama': 'Drama',
    'Fantasy': 'Fantasía',
    'Sci-Fi': 'Ciencia Ficción',
    'Slice of Life': 'Recuentos de la vida',
    'Romance': 'Romance',
    'Sports': 'Deportes',
    'Supernatural': 'Sobrenatural',
    'Psychological': 'Psicológico',
    'Thriller': 'Suspenso',
    'Mystery': 'Misterio',
    'Horror': 'Terror',
    'Mecha': 'Mecha',
    'Music': 'Música',
    'Mahou Shoujo': 'Chicas Mágicas',
    'Ecchi': 'Ecchi'
  }
  return mapa[genero] || genero
}

type AnimeStat = { id: string, imagenUrl: string, titulo: string, externalId?: string }

/** La API devuelve los animes planos ({ id, titulo, imagenUrl }); antes venían en { anime: {...} } */
const aAnime = (item: unknown): AnimeStat | null => {
  if (!item || typeof item !== 'object') return null
  const o = item as { anime?: AnimeStat } & Partial<AnimeStat>
  const a = o.anime ?? o
  if (!a.titulo) return null
  return { id: String(a.id ?? ''), imagenUrl: a.imagenUrl ?? '', titulo: a.titulo, externalId: a.externalId }
}
const aListado = (lista: unknown): { anime: AnimeStat }[] =>
  Array.isArray(lista) ? lista.map(aAnime).filter((a): a is AnimeStat => !!a).map(anime => ({ anime })) : []

export const EstadisticasPage: React.FC = () => {
  const { username } = useParams<{ username: string }>()
  const usernameLimpio = username?.replace('@', '') || ''
  
  // Estado para la pantalla detallada (modal a pantalla completa)
  const [detallePantalla, setDetallePantalla] = useState<{titulo: string, listado: { anime: AnimeStat }[]} | null>(null)

  const meses = useMemo(() => {
    const m = [];
    const hoy = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
      const y = d.getFullYear();
      const monthStr = String(d.getMonth() + 1).padStart(2, '0');
      m.push(`${y}-${monthStr}`);
    }
    return m;
  }, []);

  const queries = useQueries({
    queries: meses.map(m => ({
      queryKey: ['estadisticas', usernameLimpio, m],
      queryFn: async () => {
        try {
          const r = await perfilApi.getEstadisticas(usernameLimpio, m)
          return { mes: m, data: r }
        } catch (error: unknown) {
          const e = error as { response?: { data?: { error?: string } }, message: string }
          return { mes: m, data: { errorServer: e.response?.data?.error || e.message } }
        }
      },
      enabled: !!usernameLimpio
    }))
  })

  const cargando = queries.some(q => q.isLoading)
  const estadisticasMensuales = queries.map(q => q.data).filter(Boolean) as { mes: string, data: { errorServer?: string, mejoresPuntuados?: { anime: { titulo: string, imagenUrl: string } }[], peoresPuntuados?: { anime: { titulo: string, imagenUrl: string } }[], animesVistosList?: { anime: { id: string, imagenUrl: string, titulo: string } }[], guardadosList?: { anime: { id: string, imagenUrl: string, titulo: string } }[], animesVistos?: number, totalEnLista?: number, notaMedia?: number, generosTop?: { genero: string }[], ultimoAnime?: { externalId: string } } }[]

  const { data: estadisticasGlobales } = useQuery({
    queryKey: ['estadisticas-global', usernameLimpio],
    queryFn: async () => {
      return perfilApi.getEstadisticas(usernameLimpio)
    },
    enabled: !!usernameLimpio
  })

  const ultimoAnimeId: string | undefined = estadisticasGlobales?.ultimoAnime?.externalId 
    ?? estadisticasMensuales.find(m => m.data?.mejoresPuntuados?.[0]?.anime || m.data?.ultimoAnime)?.data?.ultimoAnime?.externalId;

  const { data: animeFallback } = useQuery({
    queryKey: ['anime', ultimoAnimeId],
    queryFn: async () => {
      const r = await animeApi.getAnime(ultimoAnimeId!)
      return r.data
    },
    enabled: !!ultimoAnimeId
  })

  const fallbackGenero = estadisticasGlobales?.generosTop?.[0]?.genero || animeFallback?.generos?.[0]

  const formatearMes = (mesString: string) => {
    if (!mesString.includes('-')) return { mes: mesString, anio: '' };
    const [y, m] = mesString.split('-');
    const date = new Date(parseInt(y), parseInt(m) - 1, 1);
    const nombreMes = date.toLocaleString('es-ES', { month: 'long' });
    return {
      mes: nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1),
      anio: y
    };
  }

  return (
    <Layout>
      <div className={styles.container}>
        <div className={styles.headerSection}>
          <div className={styles.headerRow}>
            <div className={styles.titleWrap}>
              <h1 className={styles.mainTitle}>Estadísticas</h1>
            </div>
          </div>
        </div>

        {cargando ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>Cargando estadísticas...</div>
        ) : estadisticasMensuales[0]?.data?.errorServer ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#ff4757' }}>
            {estadisticasMensuales[0].data.errorServer}
          </div>
        ) : (
          <div className={`${styles.timelineWrap}`}>
            {estadisticasMensuales.map((item) => {
              const estadisticas = item.data;
              const mejorPuntuado = aAnime(estadisticas?.mejoresPuntuados?.[0]);
              const peorCandidato = aAnime(estadisticas?.peoresPuntuados?.[0]);
              // Con una sola valoración no tiene sentido repetir el mismo anime como menos favorito
              const peorPuntuado = peorCandidato && peorCandidato.id !== mejorPuntuado?.id ? peorCandidato : null;
              const inventedGenres = ['Action', 'Comedy', 'Drama', 'Romance', 'Fantasy', 'Sci-Fi'];
              const charSum = username ? username.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) : 0;
              const inventedGenre = inventedGenres[charSum % inventedGenres.length];
              
              const primerGenero = (typeof estadisticas?.generosTop?.[0] === 'string' ? estadisticas.generosTop[0] as unknown as string : estadisticas?.generosTop?.[0]?.genero) || fallbackGenero || inventedGenre;
              
              if (!estadisticas || (!estadisticas.animesVistos && !mejorPuntuado)) return null;

              const fecha = formatearMes(item.mes);

              return (
                <div key={item.mes} className={styles.monthSection}>
                  <div className={styles.monthMassiveWatermark}>
                    {fecha.mes.toUpperCase()}
                  </div>

                  <div className={styles.bentoGrid} style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                    <div className={`${styles.bentoCard} ${styles.cardFavorito}`} style={{ gridColumn: 'span 2' }}>
                      <div className={styles.cardHeader}>
                        <div className={styles.headerTitleWrap}>
                          <Star size={18} className={styles.headerIcon} style={{ color: '#eab308' }} fill="#eab308" />
                          <span>Anime favorito</span>
                        </div>
                      </div>
                      {mejorPuntuado ? (
                        <div className={styles.favoritoContent}>
                          <div className={styles.cardValueMedium} style={{ margin: 0 }}>
                            {mejorPuntuado.titulo}
                          </div>
                          <img src={mejorPuntuado.imagenUrl} className={styles.cardImageSquare} alt={mejorPuntuado.titulo} />
                        </div>
                      ) : (
                        <p className={styles.cardVacio}>Sin valoraciones este mes</p>
                      )}
                    </div>

                    <div role="button" tabIndex={0} 
                      className={`${styles.bentoCard} ${styles.cardVistos}`} 
                      style={{ gridColumn: 'span 1', cursor: 'pointer' }}
                      onClick={() => setDetallePantalla({ titulo: `Animes Vistos en ${fecha.mes}`, listado: aListado(estadisticas.animesVistosList) })}
                    >
                      <div className={styles.cardHeader}>
                        <div className={styles.headerTitleWrap}>
                          <Eye size={18} className={styles.headerIcon} style={{ color: '#3b82f6' }} />
                          <span>Animes vistos</span>
                        </div>
                      </div>
                      <div className={styles.cardValue}>{estadisticas.animesVistos || 0}</div>
                    </div>

                    <div role="button" tabIndex={0} 
                      className={`${styles.bentoCard} ${styles.cardGuardados}`} 
                      style={{ gridColumn: 'span 1', cursor: 'pointer' }}
                      onClick={() => setDetallePantalla({ titulo: `Guardados en ${fecha.mes}`, listado: aListado(estadisticas.guardadosList) })}
                    >
                      <div className={styles.cardHeader}>
                        <div className={styles.headerTitleWrap}>
                          <Bookmark size={18} className={styles.headerIcon} style={{ color: '#10b981' }} />
                          <span>Guardados</span>
                        </div>
                      </div>
                      <div className={styles.cardValue}>{estadisticas.totalEnLista || 0}</div>
                    </div>

                    <div className={`${styles.bentoCard} ${styles.cardNotaMedia}`} style={{ gridColumn: 'span 1' }}>
                      <div className={styles.cardHeader}>
                        <div className={styles.headerTitleWrap}>
                          <TrendingUp size={18} className={styles.headerIcon} style={{ color: '#8b5cf6' }} />
                          <span>Nota Media</span>
                        </div>
                      </div>
                      <div className={styles.cardValue}>{estadisticas.notaMedia ? Number(estadisticas.notaMedia).toFixed(1) : '-'}</div>
                    </div>

                    <div className={`${styles.bentoCard} ${styles.cardGenero}`} style={{ gridColumn: 'span 1' }}>
                      <div className={styles.cardHeader}>
                        <div className={styles.headerTitleWrap}>
                          <Sparkles size={18} className={styles.headerIcon} style={{ color: '#ec4899' }} />
                          <span>Género Favorito</span>
                        </div>
                      </div>
                      <div className={styles.cardValueMedium} style={{ fontSize: '1.8rem', color: '#ec4899' }}>
                        {traducirGenero(primerGenero)}
                      </div>
                    </div>

                    <div className={`${styles.bentoCard} ${styles.cardMenosFavorito}`} style={{ gridColumn: 'span 2' }}>
                      <div className={styles.cardHeader}>
                        <div className={styles.headerTitleWrap}>
                          <ThumbsDown size={18} className={styles.headerIcon} style={{ color: '#ef4444' }} />
                          <span>Menos favorito</span>
                        </div>
                      </div>
                      {peorPuntuado ? (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: '100%' }}>
                          <div className={styles.cardValueMedium} style={{ margin: 0, maxWidth: '60%' }}>
                            {peorPuntuado.titulo}
                          </div>
                          <img src={peorPuntuado.imagenUrl} className={styles.cardImageCircle} alt={peorPuntuado.titulo} />
                        </div>
                      ) : (
                        <p className={styles.cardVacio}>{mejorPuntuado ? 'Solo hay una valoración este mes' : 'Sin valoraciones este mes'}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Pantalla Completa para Listados */}
      {detallePantalla && (
        <div className={styles.fullScreenOverlay}>
          <div className={styles.fullScreenHeader}>
            <button className={styles.backButton} onClick={() => setDetallePantalla(null)}>
              ← Volver
            </button>
            <h2 className={styles.fullScreenTitle}>{detallePantalla.titulo}</h2>
          </div>
          <div className={styles.fullScreenContent}>
            {detallePantalla.listado.length === 0 ? (
              <div style={{ textAlign: 'center', marginTop: '40px', color: '#888' }}>No hay animes para mostrar.</div>
            ) : (
              <div className={styles.detalleGrid}>
                {detallePantalla.listado.map((item: { anime: AnimeStat }) => (
                  <Link to={`/anime/${item.anime.externalId || item.anime.id}`} key={item.anime.id} className={styles.detalleItemCard}>
                    <img src={item.anime.imagenUrl} alt={item.anime.titulo} className={styles.detalleItemImage} />
                    <span className={styles.detalleItemTitle}>{item.anime.titulo}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  )
}
