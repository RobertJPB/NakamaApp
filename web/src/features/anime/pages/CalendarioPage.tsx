import React, { useState, useEffect } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { AnimeCard } from '../../../components/ui/AnimeCard'
import styles from './CalendarioPage.module.css'
import { Calendar as CalendarIcon, Clock, Sparkles, Star, ChevronRight, Bell, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useRecordatorios } from '../../../hooks/useRecordatorios'

// ─── Datos estáticos de respaldo ──────────────────────────────────────────────
const ESTRENOS_FALLBACK = [
  { externalId: '57334', titulo: 'One Piece Film: Red 2', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1244/138851l.jpg', tipo: 'Película', fechaEstreno: '2025' },
  { externalId: '58514', titulo: 'Mushoku Tensei III', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1079/138188l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '55701', titulo: 'Attack on Titan: The Final Chapters', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1876/134852l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '54998', titulo: 'JJK Season 3', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1171/129119l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '56944', titulo: 'Bleach: Thousand-Year Blood War - Final Arc', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1764/131033l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '57780', titulo: 'Dragon Ball DAIMA Season 2', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1501/142498l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '55642', titulo: 'Naruto: New Generations', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1018/134186l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '58230', titulo: 'Sword Art Online: Alicization Returns', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1222/96541l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '56815', titulo: 'Chainsaw Man Season 2', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1521/134255l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '57350', titulo: 'Demon Slayer: Infinity Castle', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1286/99889l.jpg', tipo: 'Película', fechaEstreno: '2025' },
  { externalId: '58110', titulo: 'My Hero Academia Season 8', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1218/134834l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '59028', titulo: 'Tokyo Ghoul: Rebirth', imagenUrl: 'https://cdn.myanimelist.net/images/anime/5/73199l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '57620', titulo: 'Re:Zero Season 4', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1522/128039l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '57840', titulo: 'Black Clover: Magic Emperor Arc', imagenUrl: 'https://cdn.myanimelist.net/images/anime/2/98176l.jpg', tipo: 'TV', fechaEstreno: '2025' },
  { externalId: '57090', titulo: 'Hunter x Hunter Returns', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1337/99013l.jpg', tipo: 'TV', fechaEstreno: '2025' },
]

const HORARIO_FALLBACK: Record<string, any[]> = {
  monday: [
    { externalId: '52991', titulo: 'Jujutsu Kaisen', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1171/109222l.jpg', tiempo: '23:30', score: 8.71, genres: [{mal_id:1,name:'Action'},{mal_id:2,name:'Fantasy'}], synopsis: 'Yuji Itadori busca los dedos de Ryomen Sukuna para proteger a las personas de los malditos.' },
    { externalId: '38000', titulo: 'My Hero Academia', imagenUrl: 'https://cdn.myanimelist.net/images/anime/10/78745l.jpg', tiempo: '17:30', score: 7.86, genres: [{mal_id:1,name:'Action'},{mal_id:3,name:'School'}], synopsis: 'En un mundo de superhéroes, Izuku Midoriya sueña con convertirse en el mayor héroe.' },
  ],
  tuesday: [
    { externalId: '21', titulo: 'One Piece', imagenUrl: 'https://cdn.myanimelist.net/images/anime/6/73245l.jpg', tiempo: '09:30', score: 9.09, genres: [{mal_id:1,name:'Action'},{mal_id:4,name:'Adventure'}], synopsis: 'Monkey D. Luffy y su tripulación buscan el tesoro legendario conocido como el One Piece.' },
    { externalId: '269', titulo: 'Bleach', imagenUrl: 'https://cdn.myanimelist.net/images/anime/3/40451l.jpg', tiempo: '19:00', score: 7.92, genres: [{mal_id:1,name:'Action'},{mal_id:5,name:'Supernatural'}], synopsis: 'Ichigo Kurosaki obtiene poderes de un Shinigami y lucha contra espíritus malignos llamados Hollows.' },
  ],
  wednesday: [
    { externalId: '5114', titulo: 'Fullmetal Alchemist: Brotherhood', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1223/96541l.jpg', tiempo: '17:00', score: 9.11, genres: [{mal_id:1,name:'Action'},{mal_id:8,name:'Drama'}], synopsis: 'Dos hermanos alquimistas buscan la piedra filosofal para recuperar sus cuerpos perdidos.' },
    { externalId: '11757', titulo: 'Sword Art Online', imagenUrl: 'https://cdn.myanimelist.net/images/anime/11/39717l.jpg', tiempo: '21:30', score: 7.21, genres: [{mal_id:1,name:'Action'},{mal_id:6,name:'Game'}], synopsis: 'Kirito queda atrapado en un MMORPG de realidad virtual donde morir en el juego significa morir en la vida real.' },
  ],
  thursday: [
    { externalId: '1535', titulo: 'Death Note', imagenUrl: 'https://cdn.myanimelist.net/images/anime/9/9453l.jpg', tiempo: '20:00', score: 9.0, genres: [{mal_id:7,name:'Mystery'},{mal_id:9,name:'Supernatural'}], synopsis: 'Light Yagami encuentra un cuaderno sobrenatural que le permite matar a cualquier persona escribiendo su nombre.' },
    { externalId: '31964', titulo: 'Boku no Hero Academia', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1218/134834l.jpg', tiempo: '16:30', score: 7.84, genres: [{mal_id:1,name:'Action'},{mal_id:3,name:'School'}], synopsis: 'Midoriya hereda el quirk más poderoso del mundo y comienza su camino para convertirse en el mayor héroe.' },
  ],
  friday: [
    { externalId: '16498', titulo: 'Shingeki no Kyojin', imagenUrl: 'https://cdn.myanimelist.net/images/anime/10/47347l.jpg', tiempo: '22:00', score: 9.08, genres: [{mal_id:1,name:'Action'},{mal_id:8,name:'Drama'}], synopsis: 'La humanidad vive dentro de ciudades rodeadas por enormes murallas debido a los Titanes.' },
    { externalId: '38422', titulo: 'Demon Slayer', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1286/99889l.jpg', tiempo: '23:15', score: 8.7, genres: [{mal_id:1,name:'Action'},{mal_id:10,name:'Historical'}], synopsis: 'Tanjiro Kamado se convierte en cazador de demonios para salvar a su hermana convertida en demonio.' },
  ],
  saturday: [
    { externalId: '52305', titulo: 'Dragon Ball Daima', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1501/142498l.jpg', tiempo: '18:00', score: 7.55, genres: [{mal_id:1,name:'Action'},{mal_id:4,name:'Adventure'}], synopsis: 'Una nueva aventura de Goku cuando un ritual misterioso lo convierte en niño de nuevo.' },
    { externalId: '40748', titulo: 'Chainsaw Man', imagenUrl: 'https://cdn.myanimelist.net/images/anime/1521/134255l.jpg', tiempo: '00:00', score: 8.53, genres: [{mal_id:1,name:'Action'},{mal_id:11,name:'Horror'}], synopsis: 'Denji tiene el poder de transformarse en el Hombre Motosierra al fusionarse con su demonio mascota.' },
  ],
  sunday: [
    { externalId: '1', titulo: 'Cowboy Bebop', imagenUrl: 'https://cdn.myanimelist.net/images/anime/4/19644l.jpg', tiempo: '22:30', score: 8.78, genres: [{mal_id:1,name:'Action'},{mal_id:12,name:'Space'}], synopsis: 'Un grupo de cazarrecompensas viajan por el espacio en la nave Bebop en busca de criminales.' },
    { externalId: '30276', titulo: 'One Punch Man', imagenUrl: 'https://cdn.myanimelist.net/images/anime/12/76049l.jpg', tiempo: '01:00', score: 8.62, genres: [{mal_id:1,name:'Action'},{mal_id:13,name:'Comedy'}], synopsis: 'Saitama puede derrotar a cualquier enemigo con un solo golpe y busca encontrar un oponente digno.' },
  ],
}
// ──────────────────────────────────────────────────────────────────────────────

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

  const [calendario, setCalendario] = useState<Record<string, any[]>>(HORARIO_FALLBACK)
  const [cargandoCalendario, setCargandoCalendario] = useState(false)

  const [estrenos, setEstrenos] = useState<any[]>(ESTRENOS_FALLBACK)
  const [cargandoEstrenos, setCargandoEstrenos] = useState(false)
  const [busquedaEstrenos, setBusquedaEstrenos] = useState('')
  const [usandoFallback, setUsandoFallback] = useState(true)

  const { fetchRecordatorios, toggleRecordatorio, tieneRecordatorio } = useRecordatorios()

  useEffect(() => {
    fetchRecordatorios()
  }, [fetchRecordatorios])

  useEffect(() => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    const today = days[new Date().getDay()]
    setDiaActual(today)

    const fetchUpcoming = async () => {
      try {
        const res = await fetch(
          'https://api.jikan.moe/v4/anime?status=upcoming&order_by=popularity&sort=desc&limit=25',
          { signal: AbortSignal.timeout(5000) }
        )
        const json = await res.json()
        if (!json.data || json.data.length === 0) return

        const formateados = json.data.map((anime: any) => ({
          externalId: String(anime.mal_id),
          titulo: anime.title,
          imagenUrl: anime.images?.webp?.large_image_url || anime.images?.jpg?.large_image_url || anime.images?.webp?.image_url,
          score: anime.score,
          tipo: 'TV',
          fechaEstreno: anime.aired?.string || 'Próximamente'
        }))
        setEstrenos(formateados)
        setUsandoFallback(false)
      } catch {
        // Silently fall back to static data already set
      }
    }

    const fetchSchedules = async () => {
      try {
        const res = await fetch('https://api.jikan.moe/v4/schedules', {
          signal: AbortSignal.timeout(5000)
        })
        const json = await res.json()
        if (!json.data || json.data.length === 0) return

        const agrupado: Record<string, any[]> = {
          monday: [], tuesday: [], wednesday: [], thursday: [], friday: [], saturday: [], sunday: []
        }

        json.data.forEach((anime: any) => {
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
      } catch {
        // Silently fall back to static data already set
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

        {usandoFallback && (
          <div className={styles.fallbackBanner}>
            <span>📡 Mostrando datos de referencia — los datos en vivo se cargarán cuando estén disponibles</span>
          </div>
        )}

        {/* Sección 1: Próximos Estrenos */}
        <section className={styles.section}>
          <div className={styles.sectionHeaderRow}>
            <div className={styles.sectionHeaderLeft}>
              <Sparkles className={styles.sectionIcon} size={24} color="#ffc107" />
              <h2 className={styles.sectionTitle}>Próximos Estrenos</h2>
            </div>
            <div className={styles.searchContainer}>
              <Search size={16} className={styles.searchIcon} />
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
              <div className={styles.loading}>
                <div className={styles.spinner} />
              </div>
            ) : (
              <div className={styles.estrenosRow}>
                {estrenos.filter(anime => anime.titulo.toLowerCase().includes(busquedaEstrenos.toLowerCase())).map(anime => (
                  <div key={anime.externalId} className={styles.cardWrapper} style={{ position: 'relative' }}>
                    <div className={styles.dateTag}>
                      <span>{typeof anime.fechaEstreno === 'string' ? anime.fechaEstreno.split(' to ')[0] : anime.fechaEstreno}</span>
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
                      <Bell size={16} fill={tieneRecordatorio(anime.externalId) ? 'currentColor' : 'none'} />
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
