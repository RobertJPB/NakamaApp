import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { X, Star, Check, Bookmark } from 'lucide-react'
import { bibliotecaApi } from '../api'
import styles from './MoodPlaylists.module.css'

interface Propietario {
  id: string
  username: string
  nombreDisplay: string
  avatarUrl?: string | null
}

interface ListaComunidad {
  id: string
  nombre: string
  descripcion?: string | null
  imagenUrl?: string | null
  propietario: Propietario
  totalAnimes: number
  totalGuardados: number
  portadas: string[]
  guardadaPorMi: boolean
}

interface ListaDetalle extends Omit<ListaComunidad, 'portadas'> {
  animes: {
    externalId: string
    titulo: string
    imagenUrl?: string | null
    calificacionPromedio: number | null
    anio: number | null
  }[]
}

interface Props {
  usuarioId?: string
}

const textoGuardados = (n: number) => (n === 1 ? '1 guardado' : `${n} guardados`)
const textoAnimes = (n: number) => (n === 1 ? '1 anime' : `${n} animes`)

// Cada lista de la comunidad recibe siempre el mismo color, elegido a partir de su id
const COLORES_LISTA = ['#4f3d63', '#2f6b5c', '#8a4b2a', '#36577d', '#8a3b5f', '#55703a', '#6b4a8a', '#7a5a1e']
const colorLista = (id: string) => {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const color = COLORES_LISTA[h % COLORES_LISTA.length]
  return `linear-gradient(160deg, ${color} 0%, ${color} 45%, #15161a 150%)`
}

export const ListasComunidad: React.FC<Props> = ({ usuarioId }) => {
  const queryClient = useQueryClient()
  const [abiertaId, setAbiertaId] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  const { data: listas = [], isLoading } = useQuery({
    queryKey: ['listas-comunidad', usuarioId],
    queryFn: async () => (await bibliotecaApi.getListasComunidad()).data.listas as ListaComunidad[],
    staleTime: 1000 * 60 * 2,
  })

  const { data: detalle, isLoading: cargandoDetalle } = useQuery({
    queryKey: ['lista-publica', abiertaId, usuarioId],
    queryFn: async () => (await bibliotecaApi.getListaPublica(abiertaId!)).data as ListaDetalle,
    enabled: !!abiertaId,
  })

  useEffect(() => {
    if (!abiertaId) return
    const cerrarConEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbiertaId(null) }
    window.addEventListener('keydown', cerrarConEscape)
    return () => window.removeEventListener('keydown', cerrarConEscape)
  }, [abiertaId])

  const esMia = !!detalle && detalle.propietario.id === usuarioId

  const alternarGuardado = async () => {
    if (!detalle || !usuarioId || esMia) return
    setGuardando(true)
    try {
      if (detalle.guardadaPorMi) {
        await bibliotecaApi.dejarDeGuardar(detalle.id)
        toast.success('Lista quitada de tus guardadas')
      } else {
        await bibliotecaApi.guardarLista(detalle.id)
        toast.success(`"${detalle.nombre}" guardada en tus listas`)
      }
      queryClient.invalidateQueries({ queryKey: ['lista-publica', detalle.id] })
      queryClient.invalidateQueries({ queryKey: ['listas-comunidad'] })
      queryClient.invalidateQueries({ queryKey: ['biblioteca', usuarioId] })
      queryClient.invalidateQueries({ queryKey: ['biblioteca-columnas', usuarioId] })
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } } }
      toast.error(e.response?.data?.error || 'No se pudo actualizar la lista')
    } finally {
      setGuardando(false)
    }
  }

  if (!isLoading && listas.length === 0) return null

  return (
    <section className={styles.seccion}>
      <div className={styles.cabecera}>
        <h2 className={styles.titulo}>Listas de la comunidad</h2>
        <p className={styles.subtitulo}>Listas públicas de otros usuarios. Guarda las que te gusten.</p>
      </div>

      <div className={styles.fila}>
        {isLoading
          ? Array.from({ length: 4 }, (_, i) => <div key={i} className={`${styles.tarjeta} ${styles.esqueleto}`} />)
          : listas.map((lista) => {
              // Portada propia de la lista delante; si no tiene, las de sus animes
              const portadas = [lista.imagenUrl, ...lista.portadas].filter((u): u is string => !!u)
              return (
                <button
                  key={lista.id}
                  type="button"
                  className={styles.tarjeta}
                  style={{ background: colorLista(lista.id) }}
                  onClick={() => setAbiertaId(lista.id)}
                  title={lista.descripcion ?? undefined}
                >
                  <div className={styles.portadas}>
                    {portadas[1] && <img src={portadas[1]} alt="" className={styles.portadaAtras} loading="lazy" />}
                    {portadas[0] && <img src={portadas[0]} alt="" className={styles.portadaFrente} loading="lazy" />}
                  </div>
                  <div className={styles.pie}>
                    <span className={styles.nombreTarjeta}>{lista.nombre}</span>
                    <span className={styles.detalleTarjeta}>de @{lista.propietario.username}</span>
                    <span className={styles.detalleTarjeta}>
                      {textoAnimes(lista.totalAnimes)} · <Bookmark size={11} /> {lista.totalGuardados}
                    </span>
                  </div>
                </button>
              )
            })}
      </div>

      {abiertaId && createPortal(
        <div className={styles.overlay} role="presentation" onClick={() => setAbiertaId(null)}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-label={detalle?.nombre ?? 'Lista de la comunidad'}
            onClick={(e) => e.stopPropagation()}
          >
            {cargandoDetalle || !detalle ? (
              <div className={styles.cargandoDetalle}>Cargando lista...</div>
            ) : (
              <>
                <div className={styles.modalCabecera} style={{ background: 'linear-gradient(135deg, #2b2d33 0%, #15161a 100%)' }}>
                  <div className={styles.modalCollage}>
                    {(detalle.imagenUrl ? [detalle.imagenUrl] : detalle.animes.slice(0, 4).map((a) => a.imagenUrl ?? ''))
                      .filter(Boolean)
                      .map((url, i, todas) => (
                        <img key={`${url}-${i}`} src={url} alt="" className={todas.length < 4 ? styles.imagenCompleta : undefined} />
                      ))}
                  </div>
                  <div className={styles.modalInfo}>
                    <span className={styles.etiqueta}>Lista de la comunidad</span>
                    <h3 className={styles.modalTitulo}>{detalle.nombre}</h3>
                    {detalle.descripcion && <p className={styles.modalDescripcion}>{detalle.descripcion}</p>}
                    <span className={styles.modalCuenta}>
                      <Link to={`/perfil/${detalle.propietario.username}`} className={styles.enlaceAutor}>
                        @{detalle.propietario.username}
                      </Link>
                      {' · '}{textoAnimes(detalle.totalAnimes)} · {textoGuardados(detalle.totalGuardados)}
                    </span>
                  </div>
                  <button type="button" className={styles.cerrar} onClick={() => setAbiertaId(null)} aria-label="Cerrar">
                    <X size={18} />
                  </button>
                </div>

                {usuarioId && (
                  <div className={styles.acciones}>
                    <button
                      type="button"
                      className={detalle.guardadaPorMi ? styles.botonSecundario : styles.botonGuardar}
                      onClick={alternarGuardado}
                      disabled={guardando || esMia}
                    >
                      {detalle.guardadaPorMi && <Check size={16} />}
                      {esMia
                        ? 'Es tu lista'
                        : guardando
                          ? 'Guardando...'
                          : detalle.guardadaPorMi
                            ? 'Guardada · Quitar'
                            : 'Guardar lista'}
                    </button>
                  </div>
                )}

                <ol className={styles.lista}>
                  {detalle.animes.map((anime, i) => (
                    <li key={anime.externalId}>
                      <Link to={`/anime/${anime.externalId}`} className={styles.fila_anime}>
                        <span className={styles.indice}>{i + 1}</span>
                        {anime.imagenUrl
                          ? <img src={anime.imagenUrl} alt="" className={styles.miniatura} loading="lazy" />
                          : <span className={styles.miniatura} />}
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
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </section>
  )
}
