import React, { useState, useEffect } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { AnimeCard } from '../../../components/ui/AnimeCard'
import styles from './CalendarioPage.module.css'
import { Calendar as CalendarIcon, Clock, Sparkles, Star, ChevronRight, Bell, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useRecordatorios } from '../../../hooks/useRecordatorios'
import { api } from '../../../lib/axios'

const DIAS_SEMANA = [
  { id: 'monday', label: 'Lunes' },
  { id: 'tuesday', label: 'Martes' },
  { id: 'wednesday', label: 'Miércoles' },
  { id: 'thursday', label: 'Jueves' },
  { id: 'friday', label: 'Viernes' },
  { id: 'saturday', label: 'Sábado' },
  { id: 'sunday', label: 'Domingo' }
]

const TimelineItem = ({ anime }: { anime: any }) => {
  return (
    <div className={styles.timelineItem}>
      <div className={styles.timelineTime}>
        <div className={styles.timeDot} />
        <span className={styles.timeText}>{anime.tiempo}</span>
        <span className={styles.timeZone}>JST</span>
      </div>

      <div className={styles.timelineContent}>
        <div className={styles.timelineCard}>
          <div className={styles.timelineImageWrap}>
            <img src={anime.imagenUrl} alt={anime.titulo} loading="lazy" />
          </div>

          <div className={styles.timelineInfo}>
            <h3 className={styles.timelineTitle}>{anime.titulo}</h3>

            <div className={styles.timelineMeta}>
              {anime.score ? (
                <span className={styles.scoreTag}>
                  <Star size={12} fill="currentColor" /> {anime.score}
                </span>
              ) : null}
              {anime.genres?.slice(0, 2).map((g: any) => (
                <span key={g.mal_id} className={styles.genreTag}>{g.name}</span>
              ))}
            </div>

            <p className={styles.timelineSynopsis}>
              {anime.synopsis ? (anime.synopsis.length > 120 ? anime.synopsis.substring(0, 120) + '...' : anime.synopsis) : 'Sin sinopsis disponible...'}
            </p>

            <Link to={`/anime/${anime.externalId}`} className={styles.timelineAction}>
              Ver Detalles <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export const CalendarioPage: React.FC = () => {
  const [diaActual, setDiaActual] = useState<string>('monday')

  const [calendario, setCalendario] = useState<Record<string, any[]>>({})
  const [cargandoCalendario, setCargandoCalendario] = useState(true)

  const [estrenos, setEstrenos] = useState<any[]>([])
  const [cargandoEstrenos, setCargandoEstrenos] = useState(true)
  const [busquedaEstrenos, setBusquedaEstrenos] = useState('')

  const { recordatorios, fetchRecordatorios, toggleRecordatorio, tieneRecordatorio, cargando: cargandoRec } = useRecordatorios()

  useEffect(() => {
    fetchRecordatorios()
  }, [fetchRecordatorios])

  useEffect(() => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    const today = days[new Date().getDay()]
    setDiaActual(today)

    const fetchUpcoming = async () => {
      try {
        const res = await fetch('https://api.jikan.moe/v4/anime?status=upcoming&order_by=popularity&sort=desc&limit=25')
        const json = await res.json()
        const data = json.data || []

        const formateados = data.map((anime: any) => ({
          externalId: String(anime.mal_id),
          titulo: anime.title,
          imagenUrl: anime.images?.webp?.large_image_url || anime.images?.jpg?.large_image_url || anime.images?.webp?.image_url,
          score: anime.score,
          tipo: 'TV',
          fechaEstreno: anime.aired?.string || 'Próximamente'
        }))

        setEstrenos(formateados)
      } catch (e) {
        console.error('Error fetching upcoming:', e)
      } finally {
        setCargandoEstrenos(false)
      }
    }

    const fetchSchedules = async () => {
      try {
        const res = await fetch('https://api.jikan.moe/v4/schedules')
        const json = await res.json()
        const data = json.data || []

        const agrupado: Record<string, any[]> = {
          monday: [], tuesday: [], wednesday: [], thursday: [], friday: [], saturday: [], sunday: []
        }

        data.forEach((anime: any) => {
          let dia = anime.broadcast?.day?.toLowerCase()
          if (dia) {
            dia = dia.replace('s', '')
            if (agrupado[dia]) {
              agrupado[dia].push({
                externalId: String(anime.mal_id),
                titulo: anime.title,
                imagenUrl: anime.images?.webp?.large_image_url || anime.images?.jpg?.large_image_url || anime.images?.webp?.image_url,
                score: anime.score,
                tiempo: anime.broadcast?.time || 'TBA',
                tipo: 'TV',
                genres: anime.genres || [],
                synopsis: anime.synopsis || ''
              })
            }
          }
        })

        Object.keys(agrupado).forEach(dia => {
          agrupado[dia].sort((a, b) => (a.tiempo > b.tiempo ? 1 : -1))
        })

        setCalendario(agrupado)
      } catch (e) {
        console.error('Error fetching schedules:', e)
      } finally {
        setCargandoCalendario(false)
      }
    }

    fetchUpcoming()
    fetchSchedules()
  }, [])

  return (
    <Layout>
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.headerIcon}>
            <CalendarIcon size={32} />
          </div>
          <div>
            <h1 className={styles.title}>Estrenos</h1>
            <p className={styles.subtitle}>Descubre los animes más esperados y el horario semanal de emisión</p>
          </div>
        </header>

        {/* Sección 1: Próximos Estrenos */}
          <section className={styles.section}>
            <div className={styles.sectionHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Sparkles className={styles.sectionIcon} size={24} color="#ffc107" />
                <h2 className={styles.sectionTitle}>Próximos Estrenos</h2>
              </div>
              <div className={styles.searchContainer}>
                <Search size={18} className={styles.searchIcon} />
                <input 
                  type="text" 
                  className={styles.searchInput}
                  placeholder="Buscar en estrenos..."
                  value={busquedaEstrenos}
                  onChange={(e) => setBusquedaEstrenos(e.target.value)}
                />
              </div>
            </div>

          <div className={styles.estrenosScroll}>
            {cargandoEstrenos ? (
              <div className={styles.loading}>
                <div className={styles.spinner} />
              </div>
            ) : (
              <div className={styles.estrenosRow}>
                {estrenos.filter(anime => anime.titulo.toLowerCase().includes(busquedaEstrenos.toLowerCase())).map(anime => (
                  <div key={anime.externalId} className={styles.cardWrapper} style={{ position: 'relative' }}>
                    <div className={styles.dateTag}>
                      <span>{anime.fechaEstreno.split(' to ')[0]}</span>
                    </div>
                    <button 
                      className={`${styles.bellBtn} ${tieneRecordatorio(anime.externalId) ? styles.bellActive : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleRecordatorio(anime.externalId, anime.titulo, anime.imagenUrl, anime.fechaEstreno);
                      }}
                      title="Recordarme"
                    >
                      <Bell size={18} fill={tieneRecordatorio(anime.externalId) ? "currentColor" : "none"} />
                    </button>
                    <AnimeCard
                      externalId={anime.externalId}
                      titulo={anime.titulo}
                      imagenUrl={anime.imagenUrl}
                      tipo={anime.tipo}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <hr className={styles.divider} />

        {/* Sección 2: Calendario Semanal Profesional */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <Clock className={styles.sectionIcon} size={24} color="#4cd137" />
            <h2 className={styles.sectionTitle}>Horario Semanal (En Emisión)</h2>
          </div>

          <div className={styles.diasContainer}>
            {DIAS_SEMANA.map(dia => (
              <button
                key={dia.id}
                className={`${styles.diaTab} ${diaActual === dia.id ? styles.diaActive : ''}`}
                onClick={() => setDiaActual(dia.id)}
              >
                {dia.label}
              </button>
            ))}
          </div>

          <div className={styles.contenidoDia}>
            {cargandoCalendario ? (
              <div className={styles.loading}>
                <div className={styles.spinner} />
                <p>Cargando cronograma...</p>
              </div>
            ) : (
              <>
                {calendario[diaActual]?.length > 0 ? (
                  <div className={styles.timeline}>
                    {calendario[diaActual].map((anime) => (
                      <TimelineItem key={anime.externalId} anime={anime} />
                    ))}
                  </div>
                ) : (
                  <div className={styles.empty}>
                    <p>No hay emisiones programadas para este día.</p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </Layout>
  )
}
