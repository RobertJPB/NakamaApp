import React, { useState, useEffect, useCallback } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { AnimeCard } from '../../../components/ui/AnimeCard'
import styles from './CalendarioPage.module.css'
import { Calendar as CalendarIcon, Clock, Sparkles, Star, ChevronRight, Bell, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useRecordatorios } from '../../../hooks/useRecordatorios'
import { api } from '../../../lib/axios'

// ─── Estrenos fallback ───────────────────────────────────────────────────────
const ESTRENOS_FALLBACK = [
  { externalId: '54492', titulo: 'Demon Slayer: Infinity Castle', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1286/99889.jpg', tipo: 'Película', fechaEstreno: 'Jul 4, 2025' },
  { externalId: '59977', titulo: 'Bleach: TYBW Cour 4', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1764/131033.jpg', tipo: 'TV', fechaEstreno: 'Ene 2026' },
  { externalId: '41467', titulo: 'Mushoku Tensei III', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1079/138188.jpg', tipo: 'TV', fechaEstreno: 'Oct 2025' },
  { externalId: '52991', titulo: 'Jujutsu Kaisen Season 3', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1171/109222.jpg', tipo: 'TV', fechaEstreno: 'Ene 2026' },
  { externalId: '40748', titulo: 'Chainsaw Man Season 2', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1521/134255.jpg', tipo: 'TV', fechaEstreno: 'Abr 2026' },
  { externalId: '57330', titulo: 'Hunter x Hunter 2025', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1337/99013.jpg', tipo: 'TV', fechaEstreno: 'Oct 2025' },
  { externalId: '54595', titulo: 'Re:Zero Season 4', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1522/128039.jpg', tipo: 'TV', fechaEstreno: '2026' },
  { externalId: '46569', titulo: 'Vinland Saga Season 3', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1164/110466.jpg', tipo: 'TV', fechaEstreno: '2026' },
]

const DIAS_SEMANA = [
  { id: 'monday', label: 'Lun' },
  { id: 'tuesday', label: 'Mar' },
  { id: 'wednesday', label: 'Mié' },
  { id: 'thursday', label: 'Jue' },
  { id: 'friday', label: 'Vie' },
  { id: 'saturday', label: 'Sáb' },
  { id: 'sunday', label: 'Dom' }
]

const PLACEHOLDER_IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='180' viewBox='0 0 120 180'%3E%3Crect width='120' height='180' fill='%230d0d1a'/%3E%3Ctext x='60' y='85' font-family='sans-serif' font-size='36' fill='%23ffc107' text-anchor='middle'%3E✦%3C/text%3E%3Ctext x='60' y='115' font-family='sans-serif' font-size='11' fill='%23555' text-anchor='middle'%3ENakama%3C/text%3E%3C/svg%3E"

const ScheduleCard = ({ anime, busqueda }: { anime: any, busqueda: string }) => {
  const titulo: string = anime.title || anime.titulo || ''
  if (busqueda && !titulo.toLowerCase().includes(busqueda.toLowerCase())) return null

  const imgUrl = anime.images?.jpg?.image_url || anime.images?.webp?.image_url || anime.imagenUrl || PLACEHOLDER_IMG
  const score = anime.score
  const tiempo = anime.broadcast?.time || anime.tiempo || 'TBA'
  const generos: string[] = (anime.genres || []).slice(0, 2).map((g: any) => g.name || g)
  const sinopsis: string = anime.synopsis || anime.synopsis || ''
  const externalId = String(anime.mal_id || anime.externalId)

  return (
    <div className={styles.scheduleCard}>
      <div className={styles.scheduleImgWrap}>
        <img
          src={imgUrl}
          alt={titulo}
          loading="lazy"
          onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_IMG }}
        />
        <div className={styles.scheduleTimeBadge}>
          <Clock size={11} />
          <span>{tiempo} JST</span>
        </div>
        {score ? (
          <div className={styles.scheduleScoreBadge}>
            <Star size={10} fill="currentColor" />
            <span>{score}</span>
          </div>
        ) : null}
      </div>
      <div className={styles.scheduleInfo}>
        <h3 className={styles.scheduleTitle}>{titulo}</h3>
        <div className={styles.scheduleGenres}>
          {generos.map((g, i) => <span key={i} className={styles.genreTag}>{g}</span>)}
        </div>
        {sinopsis ? (
          <p className={styles.scheduleSynopsis}>
            {sinopsis.length > 100 ? sinopsis.substring(0, 100) + '...' : sinopsis}
          </p>
        ) : null}
        <Link to={`/anime/${externalId}`} className={styles.scheduleAction}>
          Ver <ChevronRight size={14} />
        </Link>
      </div>
    </div>
  )
}

export const CalendarioPage: React.FC = () => {
  const [diaActual, setDiaActual] = useState<string>('monday')
  const [calendario, setCalendario] = useState<Record<string, any[]>>({})
  const [cargandoDia, setCargandoDia] = useState(true)
  const [estrenos, setEstrenos] = useState<any[]>(ESTRENOS_FALLBACK)
  const [cargandoEstrenos, setCargandoEstrenos] = useState(true)
  const [busquedaEstrenos, setBusquedaEstrenos] = useState('')
  const [busquedaHorario, setBusquedaHorario] = useState('')

  const { fetchRecordatorios, toggleRecordatorio, tieneRecordatorio } = useRecordatorios()

  useEffect(() => {
    fetchRecordatorios()
  }, [fetchRecordatorios])

  const fetchDia = useCallback(async (day: string, force = false) => {
    if (!force && calendario[day]?.length > 0) return
    setCargandoDia(true)
    try {
      const res = await api.get(`/api/animes/jikan/schedules/${day}`)
      const data = res.data?.data || []
      setCalendario(prev => ({ ...prev, [day]: data }))
    } catch {
      setCalendario(prev => ({ ...prev, [day]: prev[day] || [] }))
    } finally {
      setCargandoDia(false)
    }
  }, [calendario])

  useEffect(() => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    const today = days[new Date().getDay()]
    setDiaActual(today)

    // Fetch upcoming
    const fetchUpcoming = async () => {
      try {
        const res = await api.get('/api/animes/jikan/upcoming')
        const data = res.data?.data || []
        if (!data.length) return
        const formateados = data.map((anime: any) => {
          let fechaEstreno = 'Próximamente'
          if (anime.aired?.from) {
            const d = new Date(anime.aired.from)
            fechaEstreno = d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
          } else if (anime.season && anime.year) {
            const meses: Record<string, string> = { winter: 'Ene', spring: 'Abr', summer: 'Jul', fall: 'Oct' }
            fechaEstreno = `${meses[anime.season] || ''} ${anime.year}`
          }
          return {
            externalId: String(anime.mal_id),
            titulo: anime.title,
            imagenUrl: anime.images?.webp?.image_url || anime.images?.jpg?.image_url || PLACEHOLDER_IMG,
            tipo: anime.type || 'TV',
            fechaEstreno
          }
        })
        setEstrenos(formateados)
      } catch { /* usa fallback */ } finally {
        setCargandoEstrenos(false)
      }
    }

    fetchUpcoming()
    // Fetch today's schedule
    setCargandoDia(true)
    api.get(`/api/animes/jikan/schedules/${today}`)
      .then(res => {
        const data = res.data?.data || []
        setCalendario(prev => ({ ...prev, [today]: data }))
      })
      .catch(() => {})
      .finally(() => setCargandoDia(false))
  }, [])

  const handleDiaClick = (diaId: string) => {
    setDiaActual(diaId)
    setBusquedaHorario('')
    fetchDia(diaId)
  }

  const animesDelDia = calendario[diaActual] || []
  const animesDelDiaFiltrados = busquedaHorario
    ? animesDelDia.filter(a => (a.title || a.titulo || '').toLowerCase().includes(busquedaHorario.toLowerCase()))
    : animesDelDia

  return (
    <Layout>
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.headerIcon}><CalendarIcon size={26} /></div>
          <div>
            <h1 className={styles.title}>Estrenos</h1>
            <p className={styles.subtitle}>Animes más esperados y horario semanal de emisión</p>
          </div>
        </header>

        {/* ── Próximos Estrenos ── */}
        <section className={styles.section}>
          <div className={styles.sectionHeaderRow}>
            <div className={styles.sectionHeaderLeft}>
              <Sparkles size={20} color="#ffc107" />
              <h2 className={styles.sectionTitle}>Próximos Estrenos</h2>
            </div>
            <div className={styles.searchContainer}>
              <Search size={14} className={styles.searchIcon} />
              <input type="text" className={styles.searchInput} placeholder="Buscar..." value={busquedaEstrenos} onChange={e => setBusquedaEstrenos(e.target.value)} />
            </div>
          </div>

          <div className={styles.estrenosScroll}>
            {cargandoEstrenos
              ? <div className={styles.loading}><div className={styles.spinner} /></div>
              : <div className={styles.estrenosRow}>
                {estrenos
                  .filter(a => a.titulo.toLowerCase().includes(busquedaEstrenos.toLowerCase()))
                  .map(anime => (
                    <div key={anime.externalId} className={styles.estrenoCard}>
                      <div className={styles.estrenoImgWrap}>
                        <img
                          src={anime.imagenUrl}
                          alt={anime.titulo}
                          loading="lazy"
                          onError={e => { (e.target as HTMLImageElement).src = PLACEHOLDER_IMG }}
                        />
                        <button
                          className={`${styles.bellBtn} ${tieneRecordatorio(anime.externalId) ? styles.bellActive : ''}`}
                          onClick={e => { e.preventDefault(); e.stopPropagation(); toggleRecordatorio(anime.externalId, anime.titulo, anime.imagenUrl, String(anime.fechaEstreno)) }}
                          title="Recordarme"
                        >
                          <Bell size={14} fill={tieneRecordatorio(anime.externalId) ? 'currentColor' : 'none'} />
                        </button>
                        <span className={styles.estrenoTipo}>{anime.tipo}</span>
                      </div>
                      <Link to={`/anime/${anime.externalId}`} className={styles.estrenoInfoLink}>
                        <p className={styles.estrenoTitulo}>{anime.titulo}</p>
                        <p className={styles.estrenoFecha}>📅 {anime.fechaEstreno}</p>
                      </Link>
                    </div>
                  ))}
              </div>
            }
          </div>
        </section>

        <hr className={styles.divider} />

        {/* ── Horario Semanal ── */}
        <section className={styles.section}>
          <div className={styles.sectionHeaderRow}>
            <div className={styles.sectionHeaderLeft}>
              <Clock size={20} color="#4cd137" />
              <h2 className={styles.sectionTitle}>Horario Semanal</h2>
            </div>
            <div className={styles.searchContainer}>
              <Search size={14} className={styles.searchIcon} />
              <input type="text" className={styles.searchInput} placeholder="Buscar anime..." value={busquedaHorario} onChange={e => setBusquedaHorario(e.target.value)} />
            </div>
          </div>

          <div className={styles.diasContainer}>
            {DIAS_SEMANA.map(dia => (
              <button
                key={dia.id}
                className={`${styles.diaTab} ${diaActual === dia.id ? styles.diaActive : ''}`}
                onClick={() => handleDiaClick(dia.id)}
              >
                {dia.label}
              </button>
            ))}
          </div>

          <div className={styles.scheduleGrid}>
            {cargandoDia ? (
              <div className={styles.loading}>
                <div className={styles.spinner} />
                <p>Cargando...</p>
              </div>
            ) : animesDelDiaFiltrados.length > 0 ? (
              animesDelDiaFiltrados.map((anime, i) => (
                <ScheduleCard key={anime.mal_id || anime.externalId || i} anime={anime} busqueda={''} />
              ))
            ) : (
              <div className={styles.empty}>
                {busquedaHorario ? <p>No hay resultados para "{busquedaHorario}"</p> : <p>No hay emisiones programadas para este día.</p>}
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  )
}
