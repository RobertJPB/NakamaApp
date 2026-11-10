import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { X, Star, Check } from 'lucide-react'
import { api } from '../../../lib/axios'
import { bibliotecaApi } from '../api'
import styles from './MoodPlaylists.module.css'

interface AnimeMood {
  externalId: string
  titulo: string
  imagenUrl: string
  calificacionPromedio: number | null
  anio: number | null
}

interface ListaMood {
  id: string
  nombre: string
  descripcion: string
  colores: [string, string]
  animes: AnimeMood[]
}

interface Props {
  usuarioId?: string
  nombresListas: string[]
}

const fondo = (mood: ListaMood) =>
  `linear-gradient(135deg, ${mood.colores[0]} 0%, ${mood.colores[1]} 100%)`

// En las tarjetas el degradado es más sutil: casi un color plano que oscurece un poco hacia abajo
const fondoSuave = (mood: ListaMood) =>
  `linear-gradient(160deg, ${mood.colores[0]} 0%, ${mood.colores[0]} 45%, ${mood.colores[1]} 140%)`

export const MoodPlaylists: React.FC<Props> = ({ usuarioId, nombresListas }) => {
  const queryClient = useQueryClient()
  const [abierta, setAbierta] = useState<ListaMood | null>(null)
  const [progreso, setProgreso] = useState<{ hechos: number; total: number } | null>(null)

  const { data: moods = [], isLoading } = useQuery({
    queryKey: ['animes', 'moods'],
    queryFn: async () => (await api.get('/api/animes/moods')).data.moods as ListaMood[],
    staleTime: 1000 * 60 * 60,
  })

  useEffect(() => {
    if (!abierta) return
    const cerrarConEscape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !progreso) setAbierta(null) }
    window.addEventListener('keydown', cerrarConEscape)
    return () => window.removeEventListener('keydown', cerrarConEscape)
  }, [abierta, progreso])

  const yaGuardada = abierta ? nombresListas.includes(abierta.nombre) : false

  const guardar = async () => {
    if (!abierta || !usuarioId) return
    const mood = abierta
    try {
      await bibliotecaApi.crearLista({
        nombre: mood.nombre,
        descripcion: mood.descripcion,
        imagenUrl: mood.animes[0]?.imagenUrl,
      })
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } } }
      toast.error(e.response?.data?.error || 'No se pudo crear la lista')
      return
    }

    // La API acepta el id externo del anime y lo da de alta si aún no está en la base de datos
    let fallidos = 0
    setProgreso({ hechos: 0, total: mood.animes.length })
    for (const [i, anime] of mood.animes.entries()) {
      try {
        await bibliotecaApi.agregar({ animeId: anime.externalId, estado: mood.nombre })
      } catch {
        fallidos++
      }
      setProgreso({ hechos: i + 1, total: mood.animes.length })
    }
    setProgreso(null)

    queryClient.invalidateQueries({ queryKey: ['biblioteca', usuarioId] })
    queryClient.invalidateQueries({ queryKey: ['biblioteca-stats', usuarioId] })
    queryClient.invalidateQueries({ queryKey: ['biblioteca-columnas', usuarioId] })

    if (fallidos === 0) toast.success(`"${mood.nombre}" guardada en tus listas`)
    else toast(`Lista guardada, pero ${fallidos} anime(s) no se pudieron añadir`)
    setAbierta(null)
  }

  if (!isLoading && moods.length === 0) return null

  return (
    <section className={styles.seccion}>
      <div className={styles.cabecera}>
        <h2 className={styles.titulo}>¿Qué te apetece ver hoy?</h2>
        <p className={styles.subtitulo}>Listas hechas a mano según tu mood. Guárdalas en tus listas con un clic.</p>
      </div>

      <div className={styles.fila}>
        {isLoading
          ? Array.from({ length: 6 }, (_, i) => <div key={i} className={`${styles.tarjeta} ${styles.esqueleto}`} />)
          : moods.map((mood) => (
              <button
                key={mood.id}
                type="button"
                className={styles.tarjeta}
                style={{ background: fondoSuave(mood) }}
                onClick={() => setAbierta(mood)}
                title={mood.descripcion}
              >
                <div className={styles.portadas}>
                  {mood.animes[2] && <img src={mood.animes[2].imagenUrl} alt="" className={styles.portadaAtras} loading="lazy" />}
                  {mood.animes[1] && <img src={mood.animes[1].imagenUrl} alt="" className={styles.portadaMedia} loading="lazy" />}
                  {mood.animes[0] && <img src={mood.animes[0].imagenUrl} alt="" className={styles.portadaFrente} loading="lazy" />}
                </div>
                <div className={styles.pie}>
                  <span className={styles.nombreTarjeta}>{mood.nombre}</span>
                  <span className={styles.detalleTarjeta}>{mood.animes.length} animes</span>
                </div>
              </button>
            ))}
      </div>

      {/* Portal: algún contenedor del layout usa transform y desplazaría un position: fixed */}
      {abierta && createPortal(
        <div
          className={styles.overlay}
          role="presentation"
          onClick={() => { if (!progreso) setAbierta(null) }}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-label={abierta.nombre}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalCabecera} style={{ background: fondo(abierta) }}>
              <div className={styles.modalCollage}>
                {abierta.animes.slice(0, 4).map((a) => (
                  <img key={a.externalId} src={a.imagenUrl} alt="" />
                ))}
              </div>
              <div className={styles.modalInfo}>
                <span className={styles.etiqueta}>Lista según tu mood</span>
                <h3 className={styles.modalTitulo}>{abierta.nombre}</h3>
                <p className={styles.modalDescripcion}>{abierta.descripcion}</p>
                <span className={styles.modalCuenta}>{abierta.animes.length} animes</span>
              </div>
              <button
                type="button"
                className={styles.cerrar}
                onClick={() => setAbierta(null)}
                disabled={!!progreso}
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.acciones}>
              {usuarioId && (
                <button
                  type="button"
                  className={styles.botonGuardar}
                  onClick={guardar}
                  disabled={!!progreso || yaGuardada}
                >
                  {yaGuardada && <Check size={16} />}
                  {progreso
                    ? `Guardando ${progreso.hechos}/${progreso.total}...`
                    : yaGuardada
                      ? 'Ya está en tus listas'
                      : 'Guardar en mis listas'}
                </button>
              )}
            </div>

            <ol className={styles.lista}>
              {abierta.animes.map((anime, i) => (
                <li key={anime.externalId}>
                  <Link to={`/anime/${anime.externalId}`} className={styles.fila_anime}>
                    <span className={styles.indice}>{i + 1}</span>
                    <img src={anime.imagenUrl} alt="" className={styles.miniatura} loading="lazy" />
                    <span className={styles.animeTitulo}>{anime.titulo}</span>
                    <span className={styles.animeAnio}>{anime.anio ?? ''}</span>
                    <span className={styles.animeNota}>
                      {anime.calificacionPromedio != null && (
                        <>
                          <Star size={13} fill="currentColor" /> {anime.calificacionPromedio.toFixed(1)}
                        </>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>,
        document.body
      )}
    </section>
  )
}
