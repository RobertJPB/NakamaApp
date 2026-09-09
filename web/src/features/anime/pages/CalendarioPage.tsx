import React, { useState, useEffect } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { AnimeCard } from '../../../components/ui/AnimeCard'
import styles from './CalendarioPage.module.css'
import { Calendar as CalendarIcon, Clock, Sparkles, Star, ChevronRight, Bell, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useRecordatorios } from '../../../hooks/useRecordatorios'

// ─── Datos de respaldo para "Próximos Estrenos" (solo cuando Jikan falla) ─────
const ESTRENOS_FALLBACK = [
  { externalId: '57577', titulo: 'Dragon Ball Daima', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1630/148706.jpg', tipo: 'TV', fechaEstreno: 'Oct 2026' },
  { externalId: '54492', titulo: 'Demon Slayer: Infinity Castle', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1286/99889.jpg', tipo: 'Película', fechaEstreno: 'Jul 2025' },
  { externalId: '52991', titulo: 'Jujutsu Kaisen Season 3', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1171/109222.jpg', tipo: 'TV', fechaEstreno: 'Ene 2026' },
  { externalId: '59977', titulo: 'Bleach: TYBW Cour 4', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1764/131033.jpg', tipo: 'TV', fechaEstreno: 'Ene 2026' },
  { externalId: '16498', titulo: 'Attack on Titan: Movie', imagenUrl: 'https://cdn.myanimelist.net/images/anime/10/47347.jpg', tipo: 'Película', fechaEstreno: '2026' },
  { externalId: '41467', titulo: 'Mushoku Tensei III', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1079/138188.jpg', tipo: 'TV', fechaEstreno: 'Oct 2025' },
  { externalId: '54595', titulo: 'Re:Zero Season 4', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1522/128039.jpg', tipo: 'TV', fechaEstreno: '2026' },
  { externalId: '40748', titulo: 'Chainsaw Man Season 2', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1521/134255.jpg', tipo: 'TV', fechaEstreno: 'Abr 2026' },
  { externalId: '57330', titulo: 'Hunter x Hunter 2025', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1337/99013.jpg', tipo: 'TV', fechaEstreno: 'Oct 2025' },
  { externalId: '46569', titulo: 'Vinland Saga Season 3', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1164/110466.jpg', tipo: 'TV', fechaEstreno: '2026' },
  { externalId: '49387', titulo: 'Solo Leveling Season 3', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1823/149734.jpg', tipo: 'TV', fechaEstreno: 'Ene 2027' },
  { externalId: '35849', titulo: 'Black Clover: Movie', imagenUrl: 'https://cdn.myanimelist.net/images/anime/2/98176.jpg', tipo: 'Película', fechaEstreno: '2026' },
]

// ─── Horario de respaldo (usado solo cuando Jikan falla) ──────────────────────
const HORARIO_FALLBACK: Record<string, any[]> = {
  monday: [
    { externalId: '21', titulo: 'One Piece', imagenUrl: 'https://cdn.myanimelist.net/images/anime/6/73245.jpg', tiempo: '09:30', score: 9.09, genres: [{mal_id:1,name:'Action'},{mal_id:4,name:'Adventure'}], synopsis: 'Monkey D. Luffy y su tripulación buscan el tesoro legendario conocido como el One Piece.' },
    { externalId: '52991', titulo: 'Jujutsu Kaisen', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1171/109222.jpg', tiempo: '23:30', score: 8.71, genres: [{mal_id:1,name:'Action'},{mal_id:2,name:'Fantasy'}], synopsis: 'Yuji Itadori busca los dedos de Ryomen Sukuna para proteger a las personas de los malditos.' },
  ],
  tuesday: [
    { externalId: '269', titulo: 'Bleach: TYBW', imagenUrl: 'https://cdn.myanimelist.net/images/anime/3/40451.jpg', tiempo: '23:00', score: 9.1, genres: [{mal_id:1,name:'Action'},{mal_id:5,name:'Supernatural'}], synopsis: 'Ichigo y los Shinigami enfrentan a los Quincy en la batalla final.' },
  ],
  wednesday: [
    { externalId: '38422', titulo: 'Demon Slayer', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1286/99889.jpg', tiempo: '23:15', score: 8.7, genres: [{mal_id:1,name:'Action'}], synopsis: 'Tanjiro lucha para salvar a su hermana convertida en demonio.' },
  ],
  thursday: [
    { externalId: '1535', titulo: 'Death Note', imagenUrl: 'https://cdn.myanimelist.net/images/anime/9/9453.jpg', tiempo: '20:00', score: 9.0, genres: [{mal_id:7,name:'Mystery'},{mal_id:9,name:'Supernatural'}], synopsis: 'Light Yagami encuentra un cuaderno sobrenatural que le permite matar escribiendo nombres.' },
  ],
  friday: [
    { externalId: '16498', titulo: 'Attack on Titan', imagenUrl: 'https://cdn.myanimelist.net/images/anime/10/47347.jpg', tiempo: '22:00', score: 9.08, genres: [{mal_id:1,name:'Action'},{mal_id:8,name:'Drama'}], synopsis: 'La humanidad vive dentro de ciudades rodeadas por enormes murallas debido a los Titanes.' },
  ],
  saturday: [
    { externalId: '52305', titulo: 'Dragon Ball Daima', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1630/148706.jpg', tiempo: '18:00', score: 7.55, genres: [{mal_id:1,name:'Action'},{mal_id:4,name:'Adventure'}], synopsis: 'Nueva aventura de Goku convertido en niño por un ritual misterioso.' },
    { externalId: '40748', titulo: 'Chainsaw Man', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1521/134255.jpg', tiempo: '00:00', score: 8.53, genres: [{mal_id:1,name:'Action'},{mal_id:11,name:'Horror'}], synopsis: 'Denji puede transformarse en el Hombre Motosierra al fusionarse con su demonio mascota.' },
  ],
  sunday: [
    { externalId: '30276', titulo: 'One Punch Man', imagenUrl: 'https://cdn.myanimelist.net/images/anime/12/76049.jpg', tiempo: '01:00', score: 8.62, genres: [{mal_id:1,name:'Action'},{mal_id:13,name:'Comedy'}], synopsis: 'Saitama puede derrotar a cualquier enemigo con un solo golpe y busca un oponente digno.' },
  ],
}

const DIAS_SEMANA = [
  { id: 'monday', label: 'Lunes' },
  { id: 'tuesday', label: 'Martes' },
  { id: 'wednesday', label: 'Miércoles' },
  { id: 'thursday', label: 'Jueves' },
  { id: 'friday', label: 'Viernes' },
  { id: 'saturday', label: 'Sábado' },
  { id: 'sunday', label: 'Domingo' }
]

const PLACEHOLDER_IMG = 'https://placehold.co/120x180/0d0d1a/ffc107?text=Nakama'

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
            <img
              src={anime.imagenUrl}
              alt={anime.titulo}
              loading="lazy"
              onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_IMG }}
            />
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
  const [calendario, setCalendario] = useState<Record<string, any[]>>(HORARIO_FALLBACK)
  const [cargandoCalendario, setCargandoCalendario] = useState(true)
  const [estrenos, setEstrenos] = useState<any[]>(ESTRENOS_FALLBACK)
  const [cargandoEstrenos, setCargandoEstrenos] = useState(true)
  const [busquedaEstrenos, setBusquedaEstrenos] = useState('')

  const { fetchRecordatorios, toggleRecordatorio, tieneRecordatorio } = useRecordatorios()

  useEffect(() => {
    fetchRecordatorios()
  }, [fetchRecordatorios])

  useEffect(() => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    const today = days[new Date().getDay()]
    setDiaActual(today)

    // Fetch próximos estrenos
    const fetchUpcoming = async () => {
      try {
        const res = await fetch(
          'https://api.jikan.moe/v4/anime?status=upcoming&order_by=start_date&sort=asc&limit=25',
          { signal: AbortSignal.timeout(5000) }
        )
        const json = await res.json()
        if (!json.data || json.data.length === 0) return

        const formateados = json.data.map((anime: any) => {
          // Formato de fecha legible
          let fechaEstreno = 'Próximamente'
          if (anime.aired?.from) {
            const d = new Date(anime.aired.from)
            fechaEstreno = d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
          } else if (anime.season && anime.year) {
            const meses: Record<string, string> = { winter: 'Ene', spring: 'Abr', summer: 'Jul', fall: 'Oct' }
            fechaEstreno = `${meses[anime.season] || ''} ${anime.year}`
          }
          return {
            externalId: String(anime.mal_id),
            titulo: anime.title,
            imagenUrl: anime.images?.webp?.image_url || anime.images?.jpg?.image_url || PLACEHOLDER_IMG,
            score: anime.score,
            tipo: anime.type || 'TV',
            fechaEstreno
          }
        })
        setEstrenos(formateados)
      } catch {
        // usar fallback silenciosamente
      } finally {
        setCargandoEstrenos(false)
      }
    }

    // Fetch horario semanal por día (más confiable que el endpoint general)
    const fetchSchedules = async () => {
      try {
        const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
        const agrupado: Record<string, any[]> = {
          monday: [], tuesday: [], wednesday: [], thursday: [], friday: [], saturday: [], sunday: []
        }

        // Fetch solo el día actual + mañana para mayor velocidad, resto async
        const fetchDay = async (day: string) => {
          try {
            const res = await fetch(`https://api.jikan.moe/v4/schedules?filter=${day}&limit=20`, {
              signal: AbortSignal.timeout(5000)
            })
            const json = await res.json()
            if (!json.data) return
            agrupado[day] = json.data.map((anime: any) => ({
              externalId: String(anime.mal_id),
              titulo: anime.title,
              imagenUrl: anime.images?.webp?.image_url || anime.images?.jpg?.image_url || PLACEHOLDER_IMG,
              score: anime.score,
              tiempo: anime.broadcast?.time || 'TBA',
              tipo: anime.type || 'TV',
              genres: anime.genres || [],
              synopsis: anime.synopsis || ''
            })).sort((a: any, b: any) => a.tiempo > b.tiempo ? 1 : -1)
          } catch {
            // mantener fallback para ese día
          }
        }

        // Cargar el día actual primero para respuesta rápida
        await fetchDay(today)
        setCalendario({ ...HORARIO_FALLBACK, ...agrupado })
        setCargandoCalendario(false)

        // Cargar el resto en paralelo
        await Promise.allSettled(dayKeys.filter(d => d !== today).map(fetchDay))
        setCalendario({ ...agrupado })
      } catch {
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
            <CalendarIcon size={28} />
          </div>
          <div>
            <h1 className={styles.title}>Estrenos</h1>
            <p className={styles.subtitle}>Descubre los animes más esperados y el horario semanal</p>
          </div>
        </header>

        {/* Sección 1: Próximos Estrenos */}
        <section className={styles.section}>
          <div className={styles.sectionHeaderRow}>
            <div className={styles.sectionHeaderLeft}>
              <Sparkles size={22} color="#ffc107" />
              <h2 className={styles.sectionTitle}>Próximos Estrenos</h2>
            </div>
            <div className={styles.searchContainer}>
              <Search size={15} className={styles.searchIcon} />
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Buscar..."
                value={busquedaEstrenos}
                onChange={(e) => setBusquedaEstrenos(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.estrenosScroll}>
            {cargandoEstrenos ? (
              <div className={styles.loading}><div className={styles.spinner} /></div>
            ) : (
              <div className={styles.estrenosRow}>
                {estrenos
                  .filter(a => a.titulo.toLowerCase().includes(busquedaEstrenos.toLowerCase()))
                  .map(anime => (
                    <div key={anime.externalId} className={styles.cardWrapper} style={{ position: 'relative' }}>
                      <div className={styles.dateTag}>
                        <span>{anime.fechaEstreno}</span>
                      </div>
                      <button
                        className={`${styles.bellBtn} ${tieneRecordatorio(anime.externalId) ? styles.bellActive : ''}`}
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          toggleRecordatorio(anime.externalId, anime.titulo, anime.imagenUrl, String(anime.fechaEstreno))
                        }}
                        title="Recordarme"
                      >
                        <Bell size={15} fill={tieneRecordatorio(anime.externalId) ? 'currentColor' : 'none'} />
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

        {/* Sección 2: Horario Semanal */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <Clock size={22} color="#4cd137" />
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
