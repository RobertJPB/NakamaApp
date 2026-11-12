import React, { useState, useEffect, useCallback } from 'react'
import { Layout } from '../../../components/shared/Layout'
import styles from './CalendarioPage.module.css'
import { Clock, Star, ChevronRight, ChevronLeft, Bell, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useRecordatorios } from '../../../hooks/useRecordatorios'
import { animeApi, KitsuAnimeRaw } from '../api'

const DIAS_SEMANA = [
  { id: 'monday', label: 'Lun' },
  { id: 'tuesday', label: 'Mar' },
  { id: 'wednesday', label: 'Mié' },
  { id: 'thursday', label: 'Jue' },
  { id: 'friday', label: 'Vie' },
  { id: 'saturday', label: 'Sáb' },
  { id: 'sunday', label: 'Dom' }
]

const PLACEHOLDER_IMG = "https://placehold.co/120x180/1a1a2e/ffa41b.png?text=Nakama"

const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
  const target = e.target as HTMLImageElement;
  if (target.src !== PLACEHOLDER_IMG) {
    target.src = PLACEHOLDER_IMG;
  }
}

// La hora de emisión llega en hora de Japón (UTC+9); se muestra en la hora local de quien mira
const horaLocalDesdeJST = (hhmm?: string): string | null => {
  const m = hhmm?.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  const fecha = new Date(Date.UTC(2000, 0, 3, Number(m[1]) - 9, Number(m[2])))
  return fecha.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' })
}

const ScheduleCard = ({ anime, busqueda }: { anime: { mal_id?: number | string, externalId?: string | number, title?: string, titulo?: string, images?: { jpg?: { image_url?: string }, webp?: { image_url?: string } }, imagenUrl?: string, score?: number | string, broadcast?: { time?: string, timezone?: string }, episode?: number, tiempo?: string, genres?: ({ name?: string } | string)[] }, busqueda: string }) => {
  const navigate = useNavigate();
  const titulo: string = anime.title || anime.titulo || ''
  if (busqueda && !titulo.toLowerCase().includes(busqueda.toLowerCase())) return null

  const imgUrl = anime.images?.jpg?.image_url || anime.images?.webp?.image_url || anime.imagenUrl || PLACEHOLDER_IMG
  const score = anime.score
  const hora = anime.broadcast?.timezone === 'Asia/Tokyo' ? horaLocalDesdeJST(anime.broadcast?.time) : null
  const generos: string[] = (anime.genres || []).slice(0, 2).map((g: { name?: string } | string) => typeof g === 'string' ? g : (g.name || ''))

  const handleCardClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(titulo)}&page[limit]=1`);
      const json = await res.json();
      if (json.data && json.data.length > 0) {
        navigate(`/anime/${json.data[0].id}`);
      } else {
        navigate(`/?busqueda=${encodeURIComponent(titulo)}`);
      }
    } catch {
      navigate(`/?busqueda=${encodeURIComponent(titulo)}`);
    }
  }

  return (
    <div className={styles.scheduleCard}>
      <div className={styles.scheduleImgWrap}>
        <img
          src={imgUrl}
          alt={titulo}
          loading="lazy"
          onError={handleImageError}
        />
        {score ? (
          <div className={styles.scheduleScoreBadge}>
            <Star size={10} fill="currentColor" />
            <span>{score}</span>
          </div>
        ) : null}
      </div>
      <div className={styles.scheduleInfo}>
        <h3 className={styles.scheduleTitle}>{titulo}</h3>
        {(anime.episode || hora) && (
          <p className={styles.scheduleMeta}>
            {[anime.episode ? `Ep. ${anime.episode}` : null, hora].filter(Boolean).join(' · ')}
          </p>
        )}
        <div className={styles.scheduleGenres}>
          {generos.map((g, i) => <span key={i} className={styles.genreTag}>{g}</span>)}
        </div>
        <a href="#" onClick={handleCardClick} className={styles.scheduleAction}>
          Ver <ChevronRight size={14} />
        </a>
      </div>
    </div>
  )
}

interface EstrenoAnime {
  externalId: string
  titulo: string
  imagenUrl: string
  tipo: string
  fechaEstreno: string
  fechaIso?: string
  fechaObj?: Date | null
  esSoloAnio?: boolean
  userCount?: number
}

// Columnas de .estrenosRow según los breakpoints de CalendarioPage.module.css
const columnasEstrenos = (ancho: number) => {
  if (ancho <= 768) return 2
  if (ancho <= 1100) return 4
  if (ancho <= 1400) return 6
  return 8
}

export const CalendarioPage: React.FC = () => {
  const [diaActual, setDiaActual] = useState<string>('monday')
  const [calendario, setCalendario] = useState<Record<string, { mal_id?: number | string, externalId?: string | number, title?: string, titulo?: string, images?: { jpg?: { image_url?: string }, webp?: { image_url?: string } }, imagenUrl?: string, score?: number | string, broadcast?: { time?: string, timezone?: string }, episode?: number, tiempo?: string, genres?: ({ name?: string } | string)[] }[]>>({})
  const [cargandoDia, setCargandoDia] = useState(true)
  const [errorDia, setErrorDia] = useState<Record<string, boolean>>({})
  
  const [estrenos, setEstrenos] = useState<EstrenoAnime[]>([])
  const [cargandoEstrenos, setCargandoEstrenos] = useState(true)
  const [paginaEstrenos, setPaginaEstrenos] = useState(0)
  const [columnas, setColumnas] = useState(() => columnasEstrenos(window.innerWidth))

  useEffect(() => {
    const onResize = () => setColumnas(columnasEstrenos(window.innerWidth))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Si cambia el tamaño de página, volver a la primera para no quedar fuera de rango
  useEffect(() => {
    setPaginaEstrenos(0)
  }, [columnas])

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
      const res = await animeApi.jikanSchedule(day)
      const data = res.data?.data || []
      const uniqueData = Array.from(new Map(data.map((item: { mal_id?: number | string, title?: string }) => [item.mal_id || item.title, item])).values()) as { mal_id?: number | string, title?: string }[];
      setCalendario(prev => ({ ...prev, [day]: uniqueData }))
      setErrorDia(prev => ({ ...prev, [day]: false }))
    } catch {
      setCalendario(prev => ({ ...prev, [day]: prev[day] || [] }))
      setErrorDia(prev => ({ ...prev, [day]: true }))
    } finally {
      setCargandoDia(false)
    }
  }, [calendario])

  useEffect(() => {
    // Procesa y filtra estrenos en tiempo real:
    // - Descarta los que ya se estrenaron (fecha anterior a hoy o estado 'finished')
    // - Ordena cronológicamente los próximos estrenos confirmados y futuros
    const procesarEstrenos = (rawList: KitsuAnimeRaw[]) => {
      const hoy = new Date()
      hoy.setHours(0, 0, 0, 0)
      const anioActual = hoy.getFullYear()

      // Deduplicar por id
      const uniqueMap = new Map<string, KitsuAnimeRaw>()
      for (const item of rawList) {
        if (item?.id && !uniqueMap.has(String(item.id))) {
          uniqueMap.set(String(item.id), item)
        }
      }

      const formateados: EstrenoAnime[] = []

      for (const anime of uniqueMap.values()) {
        const attrs = anime.attributes || {}
        const status = attrs.status
        const rawDate: string | undefined = attrs.startDate

        // Si ya finalizó según la fuente, ya se estrenó -> retirar automáticamente
        if (status === 'finished') continue

        let fechaObj: Date | null = null
        let esSoloAnio = false
        let fechaEstreno = 'Próximamente'
        let fechaIso: string | undefined

        if (rawDate) {
          const partes = rawDate.split('-')
          const anio = parseInt(partes[0], 10)
          const mes = partes[1] ? parseInt(partes[1], 10) - 1 : 0
          const dia = partes[2] ? parseInt(partes[2], 10) : 1

          // Placeholder de fin de año (12-31 o 12-30) cuando solo se conoce el año
          if (rawDate.endsWith('-12-31') || rawDate.endsWith('-12-30')) {
            esSoloAnio = true
            // Si el año ya terminó -> ya se estrenó -> retirar
            if (anio < anioActual) continue

            fechaEstreno = `${anio}`
            fechaObj = new Date(anio, 11, 31)
            fechaIso = `${anio}-12-31`
          } else if (partes.length === 3) {
            const d = new Date(anio, mes, dia)
            d.setHours(0, 0, 0, 0)

            // Si la fecha exacta es anterior a hoy -> ya se estrenó -> retirar automáticamente
            if (d < hoy) continue
            // Si está marcado como 'current' (en emisión) y su fecha de inicio es menor o igual a hoy, ya se estrenó
            if (status === 'current' && d <= hoy) continue

            fechaObj = d
            fechaIso = rawDate
            fechaEstreno = d.toLocaleDateString('es-ES', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            })
          } else {
            if (anio < anioActual) continue
            esSoloAnio = true
            fechaEstreno = `${anio}`
            fechaObj = new Date(anio, mes, dia)
            fechaIso = rawDate
          }
        } else {
          // Sin fecha específica: solo incluir si el estado es próximo/tba/unreleased
          if (status !== 'upcoming' && status !== 'tba' && status !== 'unreleased') continue
          fechaEstreno = 'Próximamente'
        }

        const titulo = attrs.canonicalTitle || attrs.titles?.en_jp || attrs.titles?.en || 'Desconocido'
        const imagenUrl = attrs.posterImage?.small || attrs.posterImage?.medium || attrs.posterImage?.original || PLACEHOLDER_IMG
        const tipo = attrs.showType === 'movie' ? 'Película' : 'Anime'

        formateados.push({
          externalId: String(anime.id),
          titulo,
          imagenUrl,
          tipo,
          fechaEstreno,
          fechaIso,
          fechaObj,
          esSoloAnio,
          userCount: attrs.userCount || 0
        })
      }

      // Orden cronológico:
      // 1. Fechas exactas confirmadas ordenadas de más cercana a más lejana (días, semanas, próximos meses)
      // 2. Fechas de año (ej. 2027) ordenadas por año y luego popularidad
      // 3. 'Próximamente' (TBA) ordenadas por popularidad
      formateados.sort((a, b) => {
        if (a.fechaObj && !a.esSoloAnio && b.fechaObj && !b.esSoloAnio) {
          return a.fechaObj.getTime() - b.fechaObj.getTime()
        }
        if (a.fechaObj && !a.esSoloAnio && (!b.fechaObj || b.esSoloAnio)) return -1
        if ((!a.fechaObj || a.esSoloAnio) && b.fechaObj && !b.esSoloAnio) return 1

        if (a.esSoloAnio && b.esSoloAnio) {
          const diff = (a.fechaObj?.getTime() || 0) - (b.fechaObj?.getTime() || 0)
          if (diff !== 0) return diff
          return (b.userCount || 0) - (a.userCount || 0)
        }
        if (a.esSoloAnio && !b.fechaObj) return -1
        if (!a.fechaObj && b.esSoloAnio) return 1

        return (b.userCount || 0) - (a.userCount || 0)
      })

      return formateados
    }

    const fetchUpcoming = async () => {
      try {
        const CACHE_KEY = 'nakama_estrenos_raw_cache'
        const CACHE_TIME_KEY = 'nakama_estrenos_cache_time'
        const ahora = Date.now()
        const cachedRaw = sessionStorage.getItem(CACHE_KEY)
        const cachedTime = sessionStorage.getItem(CACHE_TIME_KEY)

        // Usar caché si tiene menos de 15 minutos para carga inmediata
        if (cachedRaw && cachedTime && ahora - parseInt(cachedTime, 10) < 15 * 60 * 1000) {
          try {
            const rawParsed = JSON.parse(cachedRaw)
            const procesados = procesarEstrenos(rawParsed)
            setEstrenos(procesados)
            setCargandoEstrenos(false)
          } catch {
            // Error en parseo de cache, continuar con fetch
          }
        }

        const rawList = await animeApi.getUpcomingEstrenos()
        if (Array.isArray(rawList) && rawList.length > 0) {
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(rawList))
            sessionStorage.setItem(CACHE_TIME_KEY, String(ahora))
          } catch {
            // Ignorar límite de almacenamiento
          }
          const procesados = procesarEstrenos(rawList)
          setEstrenos(procesados)
        } else if (!cachedRaw) {
          setEstrenos([])
        }
      } catch {
        if (!sessionStorage.getItem('nakama_estrenos_raw_cache')) {
          setEstrenos([])
        }
      } finally {
        setCargandoEstrenos(false)
      }
    }

    fetchUpcoming()
    
    // Fetch initial schedule for Monday
    setCargandoDia(true)
    animeApi.jikanSchedule('monday')
      .then(res => {
        const data = res.data?.data || []
        const uniqueData = Array.from(new Map(data.map((item: { mal_id?: number | string, title?: string }) => [item.mal_id || item.title, item])).values()) as { mal_id?: number | string, title?: string }[];
        setCalendario(prev => ({ ...prev, monday: uniqueData }))
      })
      .catch(() => setErrorDia(prev => ({ ...prev, monday: true })))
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
        {/* ── Próximos Estrenos (Kitsu) ── */}
        <section className={styles.section}>
          <div className={styles.sectionHeaderRow}>
            <div className={styles.sectionHeaderLeft}>
              <h2 className={styles.sectionTitle}>Próximos Estrenos</h2>
            </div>
            <div className={styles.searchContainer}>
              <input type="text" className={styles.searchInput} placeholder="Buscar..." value={busquedaEstrenos} onChange={e => { setBusquedaEstrenos(e.target.value); setPaginaEstrenos(0); }} />
            </div>
          </div>

          <div className={styles.estrenosScroll}>
            {cargandoEstrenos
              ? <div className={styles.loading}><div className={styles.spinner} /></div>
              : (() => {
                  const estrenosFiltrados = estrenos.filter(a => a.titulo.toLowerCase().includes(busquedaEstrenos.toLowerCase()));
                  const ESTRENOS_POR_PAGINA = columnas * 2;
                  const totalPaginas = Math.ceil(estrenosFiltrados.length / ESTRENOS_POR_PAGINA);
                  const estrenosPaginados = estrenosFiltrados.slice(paginaEstrenos * ESTRENOS_POR_PAGINA, (paginaEstrenos + 1) * ESTRENOS_POR_PAGINA);

                  if (estrenosFiltrados.length === 0) {
                    return (
                      <div className={styles.empty}>
                        <p>{busquedaEstrenos ? `No se encontraron estrenos para "${busquedaEstrenos}"` : 'No hay próximos estrenos programados por el momento.'}</p>
                      </div>
                    );
                  }

                  return (
                    <>
                      <div className={styles.estrenosRow}>
                        {estrenosPaginados.map(anime => (
                          <div key={anime.externalId} className={styles.estrenoCard}>
                            <div className={styles.estrenoImgWrap}>
                              <img
                                src={anime.imagenUrl}
                                alt={anime.titulo}
                                loading="lazy"
                                onError={handleImageError}
                              />
                              <button
                                className={`${styles.bellBtn} ${tieneRecordatorio(anime.externalId) ? styles.bellActive : ''}`}
                                onClick={e => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  toggleRecordatorio(
                                    anime.externalId,
                                    anime.titulo,
                                    anime.imagenUrl,
                                    anime.fechaIso || anime.fechaEstreno
                                  );
                                }}
                                title={tieneRecordatorio(anime.externalId) ? "Recordatorio activado" : "Recordarme estreno"}
                              >
                                <Bell size={14} fill={tieneRecordatorio(anime.externalId) ? 'currentColor' : 'none'} />
                              </button>
                              <span className={styles.estrenoTipo}>{anime.tipo}</span>
                            </div>
                            <Link to={`/anime/${anime.externalId}`} className={styles.estrenoInfoLink}>
                              <p className={styles.estrenoTitulo}>{anime.titulo}</p>
                              <p className={styles.estrenoFecha}>{anime.fechaEstreno}</p>
                            </Link>
                          </div>
                        ))}
                      </div>
                      {totalPaginas > 1 && (
                        <div className={styles.paginacionEstrenos}>
                          <button
                            className={styles.paginacionBtn}
                            onClick={() => setPaginaEstrenos(p => Math.max(0, p - 1))}
                            disabled={paginaEstrenos === 0}
                            title="Página anterior"
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <span className={styles.paginacionInfo}>
                            {paginaEstrenos + 1} / {totalPaginas}
                          </span>
                          <button
                            className={styles.paginacionBtn}
                            onClick={() => setPaginaEstrenos(p => Math.min(totalPaginas - 1, p + 1))}
                            disabled={paginaEstrenos >= totalPaginas - 1}
                            title="Página siguiente"
                          >
                            <ChevronRight size={20} />
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()
            }
          </div>
        </section>

        <hr className={styles.divider} />

        {/* ── Horario Semanal (Jikan/Fallback) ── */}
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
                {busquedaHorario ? (
                  <p>No hay resultados para "{busquedaHorario}"</p>
                ) : errorDia[diaActual] ? (
                  <>
                    <p>No se pudo cargar el horario.</p>
                    <button type="button" className={styles.btnReintentar} onClick={() => fetchDia(diaActual, true)}>
                      Reintentar
                    </button>
                  </>
                ) : (
                  <p>No hay emisiones programadas para este día.</p>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  )
}
