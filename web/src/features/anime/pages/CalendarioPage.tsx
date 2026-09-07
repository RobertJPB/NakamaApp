import React, { useState, useEffect } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { AnimeCard } from '../../../components/ui/AnimeCard'
import { translateToSpanish } from '../../../lib/translate'
import styles from './CalendarioPage.module.css'
import { Calendar as CalendarIcon, Clock } from 'lucide-react'

const DIAS_SEMANA = [
  { id: 'monday', label: 'Lunes' },
  { id: 'tuesday', label: 'Martes' },
  { id: 'wednesday', label: 'Miércoles' },
  { id: 'thursday', label: 'Jueves' },
  { id: 'friday', label: 'Viernes' },
  { id: 'saturday', label: 'Sábado' },
  { id: 'sunday', label: 'Domingo' }
]

export const CalendarioPage: React.FC = () => {
  const [diaActual, setDiaActual] = useState<string>('monday')
  const [calendario, setCalendario] = useState<Record<string, any[]>>({})
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    // Determinar dia actual en base al tiempo local
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    const today = days[new Date().getDay()]
    setDiaActual(today)
    
    // Fetch desde Jikan API para tener el calendario real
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
          // Jikan devuelve 'Mondays', 'Tuesdays', etc. a veces
          if (dia) {
            dia = dia.replace('s', '')
            if (agrupado[dia]) {
              agrupado[dia].push({
                externalId: String(anime.mal_id),
                titulo: anime.title,
                imagenUrl: anime.images?.webp?.image_url || anime.images?.jpg?.image_url,
                score: anime.score,
                tiempo: anime.broadcast?.time || 'TBA',
                tipo: 'TV'
              })
            }
          }
        })
        
        // Ordenar por hora (simplificado)
        Object.keys(agrupado).forEach(dia => {
          agrupado[dia].sort((a, b) => (a.tiempo > b.tiempo ? 1 : -1))
        })
        
        setCalendario(agrupado)
      } catch (e) {
        console.error('Error fetching schedules:', e)
      } finally {
        setCargando(false)
      }
    }
    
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
            <h1 className={styles.title}>Calendario Semanal</h1>
            <p className={styles.subtitle}>Descubre qué animes se estrenan cada día de la semana</p>
          </div>
        </header>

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
          {cargando ? (
            <div className={styles.loading}>
              <div className={styles.spinner} />
              <p>Cargando calendario...</p>
            </div>
          ) : (
            <>
              {calendario[diaActual]?.length > 0 ? (
                <div className={styles.grid}>
                  {calendario[diaActual].map((anime) => (
                    <div key={anime.externalId} className={styles.cardWrapper}>
                      <div className={styles.timeTag}>
                        <Clock size={14} />
                        <span>{anime.tiempo} (JST)</span>
                      </div>
                      <AnimeCard 
                        externalId={anime.externalId}
                        titulo={anime.titulo}
                        imagenUrl={anime.imagenUrl}
                        tipo={anime.tipo}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.empty}>
                  <p>No hay estrenos programados para este día.</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  )
}
