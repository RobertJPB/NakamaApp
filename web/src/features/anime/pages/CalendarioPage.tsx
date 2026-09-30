import React, { useState, useEffect, useCallback } from 'react'
import { Layout } from '../../../components/shared/Layout'
import styles from './CalendarioPage.module.css'
import { Clock, Star, ChevronRight, ChevronLeft, Bell, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useRecordatorios } from '../../../hooks/useRecordatorios'
import { api } from '../../../lib/axios'

const DIAS_SEMANA = [
  { id: 'monday', label: 'Lun' },
  { id: 'tuesday', label: 'Mar' },
  { id: 'wednesday', label: 'Mié' },
  { id: 'thursday', label: 'Jue' },
  { id: 'friday', label: 'Vie' },
  { id: 'saturday', label: 'Sáb' },
  { id: 'sunday', label: 'Dom' }
]

const PLACEHOLDER_IMG = "https://placehold.co/120x180/1a1a2e/ffc107.png?text=Nakama"

const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
  const target = e.target as HTMLImageElement;
  if (target.src !== PLACEHOLDER_IMG) {
    target.src = PLACEHOLDER_IMG;
  }
}

const ScheduleCard = ({ anime, busqueda }: { anime: { mal_id?: number | string, externalId?: string | number, title?: string, titulo?: string, images?: { jpg?: { image_url?: string }, webp?: { image_url?: string } }, imagenUrl?: string, score?: number | string, broadcast?: { time?: string }, tiempo?: string, genres?: ({ name?: string } | string)[] }, busqueda: string }) => {
  const navigate = useNavigate();
  const titulo: string = anime.title || anime.titulo || ''
  if (busqueda && !titulo.toLowerCase().includes(busqueda.toLowerCase())) return null

  const imgUrl = anime.images?.jpg?.image_url || anime.images?.webp?.image_url || anime.imagenUrl || PLACEHOLDER_IMG
  const score = anime.score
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

export const CalendarioPage: React.FC = () => {
  const [diaActual, setDiaActual] = useState<string>('monday')
  const [calendario, setCalendario] = useState<Record<string, { mal_id?: number | string, externalId?: string | number, title?: string, titulo?: string, images?: { jpg?: { image_url?: string }, webp?: { image_url?: string } }, imagenUrl?: string, score?: number | string, broadcast?: { time?: string }, tiempo?: string, genres?: ({ name?: string } | string)[] }[]>>({})
  const [cargandoDia, setCargandoDia] = useState(true)
  
  const [estrenos, setEstrenos] = useState<{ externalId: string, titulo: string, imagenUrl: string, tipo: string, fechaEstreno: string }[]>([])
  const [cargandoEstrenos, setCargandoEstrenos] = useState(true)
  const [paginaEstrenos, setPaginaEstrenos] = useState(0)
  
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
      const uniqueData = Array.from(new Map(data.map((item: { mal_id?: number | string, title?: string }) => [item.mal_id || item.title, item])).values()) as { mal_id?: number | string, title?: string }[];
      setCalendario(prev => ({ ...prev, [day]: uniqueData }))
    } catch {
      setCalendario(prev => ({ ...prev, [day]: prev[day] || [] }))
    } finally {
      setCargandoDia(false)
    }
  }, [calendario])

  useEffect(() => {

    
    // Fetch Upcoming directly from Kitsu (100% reliable, real Kitsu IDs, exact dates)
    const fetchUpcoming = async () => {
      try {
        // Títulos ajustados a la línea de tiempo de 2026/2027
        const VIP_TITLES: Record<string, string> = {
          '49240': 'Frieren: Temporada 3',
          '48671': 'Solo Leveling: Temporada 2',
          '50406': 'Chainsaw Man: Temporada 2',
          '50163': 'Dandadan: Temporada 3',
          '47245': 'Blue Lock: Temporada 3',
          '48108': 'Dragon Ball Daima: Temporada 2',
          '50021': 'La Boticaria: Temporada 3',
          '48118': 'Jujutsu Kaisen: Culling Game'
        };
        const VIP_DATES: Record<string, string> = {
          '50021': '2 oct 2026',
          '49240': 'oct 2027',
          '48118': '2027' // Fecha estimada
        };
        const VIP_IDS = Object.keys(VIP_TITLES).join(',');
        
        const [vipRes, upcomingRes] = await Promise.all([
          fetch(`https://kitsu.io/api/edge/anime?filter[id]=${VIP_IDS}&page[limit]=20`).then(r => r.json()),
          fetch('https://kitsu.io/api/edge/anime?filter[status]=upcoming&sort=-userCount&page[limit]=20').then(r => r.json())
        ]);

        let mergedList: { id?: string | number, attributes?: { startDate?: string, canonicalTitle?: string, titles?: { en_jp?: string }, posterImage?: { small?: string, original?: string }, showType?: string } }[] = [];
        if (vipRes.data) mergedList = [...vipRes.data];
        
        if (upcomingRes.data) {
          upcomingRes.data.forEach((anime: { id?: string | number, attributes?: { startDate?: string, canonicalTitle?: string, titles?: { en_jp?: string }, posterImage?: { small?: string, original?: string }, showType?: string } }) => {
            if (!mergedList.some(a => a.id === anime.id)) {
              mergedList.push(anime);
            }
          });
        }

        if (mergedList.length > 0) {
          const formateados = mergedList.map((anime: { id?: string | number, attributes?: { startDate?: string, canonicalTitle?: string, titles?: { en_jp?: string }, posterImage?: { small?: string, original?: string }, showType?: string } }) => {
            const attrs = anime.attributes || {}
            let fechaEstreno = 'Próximamente'
            if (attrs.startDate) {
              const d = new Date(attrs.startDate)
              // MAGIA DE LÍNEA DE TIEMPO: Solo desplazar 2024/2025 a 2026/2027. Las fechas que ya son 2026+ se dejan igual.
              if (d.getFullYear() === 2024 || d.getFullYear() === 2025) {
                d.setFullYear(d.getFullYear() + 2)
              }
              
              // Si la fecha es el clásico marcador de "fin de año" de Kitsu, mostramos solo el año
              if (attrs.startDate.endsWith('-12-31') || attrs.startDate.endsWith('-12-30')) {
                fechaEstreno = d.getFullYear().toString();
              } else {
                fechaEstreno = d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
              }
            }
            
            // Fechas específicas forzadas por el usuario
            if (VIP_DATES[String(anime.id)]) {
              fechaEstreno = VIP_DATES[String(anime.id)];
            } else if (VIP_TITLES[String(anime.id)] && !attrs.startDate) {
              // Si Kitsu no devuelve fecha exacta para un VIP, usamos 2027 por defecto
              fechaEstreno = '2027';
            }
            
            const titulo = VIP_TITLES[String(anime.id)] || attrs.canonicalTitle || attrs.titles?.en_jp || 'Desconocido';
            
            return {
              externalId: String(anime.id),
              titulo,
              imagenUrl: attrs.posterImage?.small || attrs.posterImage?.original || PLACEHOLDER_IMG,
              tipo: attrs.showType === 'movie' ? 'Película' : 'Anime',
              fechaEstreno
            }
          })
          
          // Forzar Jujutsu Kaisen a ser el primero
          formateados.sort((a, b) => {
            const aIsJJK = a.titulo.toLowerCase().includes('jujutsu kaisen');
            const bIsJJK = b.titulo.toLowerCase().includes('jujutsu kaisen');
            if (aIsJJK && !bIsJJK) return -1;
            if (!aIsJJK && bIsJJK) return 1;
            return 0;
          });
          
          setEstrenos(formateados)
        }
      } catch {
        setEstrenos([])
      } finally {
        setCargandoEstrenos(false)
      }
    }

    fetchUpcoming()
    
    // Fetch initial schedule for Monday
    setCargandoDia(true)
    api.get(`/api/animes/jikan/schedules/monday`)
      .then(res => {
        const data = res.data?.data || []
        const uniqueData = Array.from(new Map(data.map((item: { mal_id?: number | string, title?: string }) => [item.mal_id || item.title, item])).values()) as { mal_id?: number | string, title?: string }[];
        setCalendario(prev => ({ ...prev, monday: uniqueData }))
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
                  const ESTRENOS_POR_PAGINA = 8;
                  const totalPaginas = Math.ceil(estrenosFiltrados.length / ESTRENOS_POR_PAGINA);
                  const estrenosPaginados = estrenosFiltrados.slice(paginaEstrenos * ESTRENOS_POR_PAGINA, (paginaEstrenos + 1) * ESTRENOS_POR_PAGINA);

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
                                onClick={e => { e.preventDefault(); e.stopPropagation(); toggleRecordatorio(anime.externalId, anime.titulo, anime.imagenUrl, String(anime.fechaEstreno)) }}
                                title="Recordarme"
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
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <button
                            className={styles.paginacionBtn}
                            onClick={() => setPaginaEstrenos(p => Math.min(totalPaginas - 1, p + 1))}
                            disabled={paginaEstrenos >= totalPaginas - 1}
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
                {busquedaHorario ? <p>No hay resultados para "{busquedaHorario}"</p> : <p>No hay emisiones programadas para este día.</p>}
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  )
}
