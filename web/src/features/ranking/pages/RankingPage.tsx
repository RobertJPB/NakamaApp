import React, { useState } from 'react'
import { Layout }    from '../../../components/shared/Layout'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import { Star, Eye, Heart, ChevronDown } from 'lucide-react'
import { tipoAnimeLabel } from '../../../lib/animeLabels'
import styles        from './RankingPage.module.css'

type Tab = 'puntuados' | 'vistos' | 'gustados'

const TAB_CONFIG: Record<Tab, { label: string; icon: React.ReactNode; endpoint: string }> = {
  puntuados: {
    label:    'Mejor Puntuados',
    icon:     <Star  size={14} />,
    endpoint: '/api/ranking',
  },
  vistos: {
    label:    'Más Vistos',
    icon:     <Eye   size={14} />,
    endpoint: '/api/ranking/mas-vistos',
  },
  gustados: {
    label:    'Más Gustados',
    icon:     <Heart size={14} />,
    endpoint: '/api/ranking/mas-gustados',
  },
}

// Normaliza la respuesta al mismo formato interno
function normalizar(data: unknown[], tab: Tab): { externalId: string; titulo: string; imagenUrl: string; tipo?: string; anio?: number; calificacion: number; count?: number }[] {
  if (tab === 'puntuados') {
    return (data as { externalId: string, titulo: string, imagenUrl: string, tipo?: string, anio?: number, calificacionPromedio?: number | string }[]).map(a => ({
      externalId:   a.externalId,
      titulo:      a.titulo,
      imagenUrl:   a.imagenUrl,
      tipo:        a.tipo,
      anio:        a.anio,
      calificacion: Number(a.calificacionPromedio),
    }))
  }
  // mas-vistos / mas-gustados → { anime: {...}, count: number }
  return (data as { anime: { externalId: string, titulo: string, imagenUrl: string, tipo?: string, anio?: number, calificacionPromedio?: number | string }, count?: number }[]).map(r => ({
    externalId:   r.anime.externalId,
    titulo:      r.anime.titulo,
    imagenUrl:   r.anime.imagenUrl,
    tipo:        r.anime.tipo,
    anio:        r.anime.anio,
    calificacion: Number(r.anime.calificacionPromedio),
    count:        r.count,
  }))
}

// Estrellas a escala 5 basadas en calificación (0–10)
function renderEstrellas(cal: number) {
  const filled = Math.round(cal / 2)
  const empty  = 5 - filled
  return (
    <span className={styles.filaEstrellas}>
      {'★'.repeat(filled)}{'☆'.repeat(empty)}
    </span>
  )
}

export const RankingPage: React.FC = () => {
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('puntuados')

  const { data: items = [], isLoading: cargando } = useQuery({
    queryKey: ['ranking', tab],
    queryFn: async () => {
      const cfg = TAB_CONFIG[tab]
      const { data } = await api.get(cfg.endpoint, { params: { limit: 100 } })
      return normalizar(Array.isArray(data) ? data : [], tab)
    },
    staleTime: 5 * 60 * 1000 // Cache for 5 minutes
  })

  const visibleItems = items.filter(anime => tab === 'puntuados' || (anime.count ?? 0) > 0)

  return (
    <Layout>
      <div className={styles.wrap}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.titulo}>Ranking</h1>
            <p className={styles.subtitulo}>
              {tab === 'puntuados' && 'Los 100 animes mejor calificados de la comunidad'}
              {tab === 'vistos'    && 'Los animes que más usuarios están viendo ahora'}
              {tab === 'gustados'  && 'Los animes con más likes de la comunidad'}
            </p>
          </div>
          <div className={styles.selectContainer}>
            <select
              className={styles.selectToggle}
              value={tab}
              onChange={(e) => {
                const key = e.target.value as Tab
                setTab(key)
              }}
            >
              {(Object.entries(TAB_CONFIG) as [Tab, typeof TAB_CONFIG[Tab]][]).map(([key, c]) => (
                <option key={key} value={key}>
                  {c.label}
                </option>
              ))}
            </select>
            <ChevronDown className={styles.selectChevron} size={18} />
          </div>
        </div>

        {cargando ? (
          <div className={styles.skeletonList}>
            {Array.from({ length: 15 }).map((_, i) => (
              <div key={i} className={styles.skeletonRow} />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className={styles.vacio}>
            {tab === 'puntuados' ? (
              <>
                <p>No se pudo cargar el ranking global.</p>
                <span>Vuelve a intentarlo en unos minutos.</span>
              </>
            ) : (
              <>
                <p>No hay datos suficientes todavía.</p>
                <span>Agrega animes a tus listas para que aparezcan aquí.</span>
              </>
            )}
          </div>
        ) : (
          <div className={styles.lista}>
            {visibleItems.map((anime, index) => (
              <div tabIndex={0}
                key={anime.externalId}
                className={styles.fila}
                onClick={() => navigate(`/anime/${anime.externalId}`, { state: { initialAnime: { externalId: anime.externalId, titulo: anime.titulo, imagenUrl: anime.imagenUrl, calificacionPromedio: anime.calificacion } } })}
                role="link"
              >
                {/* Posición */}
                <span className={`${styles.posicion} ${index < 3 ? styles.top3 : ''}`}>
                  {index + 1}
                </span>

                {/* Poster */}
                <div className={styles.poster}>
                  <img src={anime.imagenUrl} alt={anime.titulo} loading="lazy" />
                </div>

                {/* Info */}
                <div className={styles.filaDatos}>
                  <p className={styles.filaTitulo}>{anime.titulo}</p>
                  <p className={styles.filaMeta}>{[tipoAnimeLabel(anime.tipo), anime.anio].filter(Boolean).join(' · ')}</p>

                  <div className={styles.filaRating}>
                    {renderEstrellas(anime.calificacion)}
                    <span className={styles.filaNumero}>{anime.calificacion.toFixed(1)}</span>
                    <span className={styles.filaTotal}>/10</span>
                  </div>
                </div>

                {/* Métrica principal según tab */}
                <div className={styles.metrica}>
                  {tab === 'puntuados' && (
                    <>
                      <span className={styles.metricaValor}>{anime.calificacion.toFixed(2)}</span>
                      <span className={styles.metricaLabel}>puntuación</span>
                    </>
                  )}
                  {tab === 'vistos' && (
                    <>
                      <span className={styles.metricaValor}>{anime.count ?? 0}</span>
                      <span className={styles.metricaLabel}>viendo</span>
                    </>
                  )}
                  {tab === 'gustados' && (
                    <>
                      <span className={styles.metricaValor}>{anime.count ?? 0}</span>
                      <span className={styles.metricaLabel}>Me Gusta</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}
