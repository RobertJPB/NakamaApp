import React, { useEffect, useRef, useState } from 'react'
import { Layout }   from '../../../components/shared/Layout'
import { feedApi } from '../api'
import { useAuthStore } from '../../../store/authStore'
import { ComposerTrigger } from '../components/ComposerTrigger'
import { ReviewModal, type ReviewModalResenaToEdit } from '../../anime/components/ReviewModal'
import { ReportarModal } from '../../../components/shared/ReportarModal'

import { NewsSection } from '../components/NewsSection'
import { SuggestedUsers } from '../components/SuggestedUsers'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import styles       from './FeedPage.module.css'
import { PostCard } from '../components/PostCard'
import { ErrorBoundary } from '../../../components/shared/ErrorBoundary'



const SpoilerText: React.FC<{ contenido?: string, contieneSpoiler?: boolean }> = ({ contenido, contieneSpoiler }) => {
  const [mostrar, setMostrar] = useState(false);
  const [expandido, setExpandido] = useState(false);
  const [mostrarVerMas, setMostrarVerMas] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (textRef.current && !expandido) {
      setMostrarVerMas(textRef.current.scrollHeight > textRef.current.clientHeight)
    }
  }, [contenido, mostrar, expandido])

  if (contieneSpoiler && !mostrar) {
    return (
      <div className={styles.spoilerWrap}>
        <p className={styles.spoilerAviso}>⚠ Esta publicación contiene spoilers</p>
        <button className={styles.spoilerBtn} onClick={() => setMostrar(true)}>
          Mostrar de todas formas
        </button>
      </div>
    );
  }
  return (
    <>
      <p ref={textRef} className={`${styles.entradaResena} ${expandido ? styles.expanded : ''}`}>{contenido}</p>
      {mostrarVerMas && !expandido && (
        <button className={styles.verMasTextBtn} onClick={() => setExpandido(true)}>
          Ver más
        </button>
      )}
    </>
  );
}

import type { FeedItemDTO, FeedOpcionEncuesta } from '@nakama/shared'

/** Forma transitoria de un ítem feed creado localmente antes de recibir la respuesta del servidor */
type OptimisticFeedItem = FeedItemDTO & {
  actorUsername?: string
  actorNombre?: string
  actorAvatar?: string
  actorMarco?: string
  animeTitulo?: string
  externalId?: string
  animeImagen?: string
  hasMoreComments?: boolean
  calificacion?: number
  contieneSpoiler?: boolean
  etiquetas?: string[]
  referencia?: {
    tema?: string
    contenido?: string
    opciones?: unknown
    imagenUrl?: string
  }
}

export const FeedPage: React.FC = () => {

  const usuario              = useAuthStore(s => s.usuario)
  const queryClient          = useQueryClient()

  // Infinite Query for Feed
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: cargando
  } = useInfiniteQuery({
    queryKey: ['feed'],
    queryFn: async ({ pageParam = '' }) => {
      const url = pageParam 
        ? `/api/feed?cursor=${encodeURIComponent(pageParam as string)}&limit=20` 
        : '/api/feed?limit=20'
      const data = await feedApi.getFeedCursor(url)
      return Array.isArray(data) ? data : []
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.length < 20) return undefined
      return lastPage[lastPage.length - 1]?.creadoEn
    },
    initialPageParam: ''
  })

  const feed = data?.pages.flat() || []

  // UI State
  const [modalAbierto, setModalAbierto] = useState(false)
  const [menuAbiertoId, setMenuAbiertoId] = useState<string | null>(null)
  
  // Edit State
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [editContenido, setEditContenido] = useState('')
  const [editingResena, setEditingResena] = useState<ReviewModalResenaToEdit | null>(null)
  
  // Custom modal state for deleting
  const [itemToDelete, setItemToDelete] = useState<{ id: string, tipo: string } | null>(null)

  // Mutations
  const votarMutation = useMutation({
    mutationFn: async ({ opcionId }: { publicacionId: string, opcionId: string }) => {
      await feedApi.votarEncuesta(opcionId)
    },
    onMutate: async ({ publicacionId, opcionId }) => {
      await queryClient.cancelQueries({ queryKey: ['feed'] })
      const prevFeed = queryClient.getQueryData(['feed'])

      queryClient.setQueryData(['feed'], (old: { pages: { id: string, opciones?: { id: string, hasVoted?: boolean, votos: number }[], referencia?: { opciones?: { id: string, hasVoted?: boolean, votos: number }[], contenido?: string }, contenido?: string, referenciaId?: string, tipo?: string }[][] } | undefined) => {
        if (!old) return old
        return {
          ...old,
          pages: old.pages.map((page: { id: string, opciones?: { id: string, hasVoted?: boolean, votos: number }[], referencia?: { opciones?: { id: string, hasVoted?: boolean, votos: number }[], contenido?: string }, contenido?: string, referenciaId?: string, tipo?: string }[]) => page.map((entrada) => {
            if (entrada.id === publicacionId && (entrada.opciones || entrada.referencia?.opciones)) {
              const isRef = !!entrada.referencia?.opciones
              const opts = isRef ? entrada.referencia?.opciones : entrada.opciones
              
              const votedOption = opts?.find((o: { hasVoted?: boolean }) => o.hasVoted)
              let accion = 'voted'
              if (votedOption) {
                accion = votedOption.id === opcionId ? 'unvoted' : 'changed'
              }

              const updatedOptions = opts?.map((o: { id: string, hasVoted?: boolean, votos: number }) => {
                if (accion === 'unvoted') {
                  if (o.id === opcionId) return { ...o, votos: Math.max(0, o.votos - 1), hasVoted: false }
                } else if (accion === 'changed') {
                  if (o.id === opcionId) return { ...o, votos: o.votos + 1, hasVoted: true }
                  if (o.hasVoted) return { ...o, votos: Math.max(0, o.votos - 1), hasVoted: false }
                } else if (accion === 'voted') {
                  if (o.id === opcionId) return { ...o, votos: o.votos + 1, hasVoted: true }
                }
                return o
              })
              if (isRef) return { ...entrada, referencia: { ...entrada.referencia, opciones: updatedOptions } }
              return { ...entrada, opciones: updatedOptions }
            }
            return entrada
          }))
        }
      })

      return { prevFeed }
    },
    onError: (err, variables, context) => {
      if (context?.prevFeed) queryClient.setQueryData(['feed'], context.prevFeed)
      alert('Error al votar')
    }
  })

  const editarMutation = useMutation({
    mutationFn: async ({ id, contenido }: { id: string, contenido: string }) => {
      await feedApi.editarPublicacion(id, contenido)
    },
    onMutate: async ({ id, contenido }) => {
      await queryClient.cancelQueries({ queryKey: ['feed'] })
      const prevFeed = queryClient.getQueryData(['feed'])

      queryClient.setQueryData(['feed'], (old: { pages: { id: string, referencia?: { contenido?: string }, contenido?: string }[][] } | undefined) => {
        if (!old) return old
        return {
          ...old,
          pages: old.pages.map((page: { id: string, referencia?: { contenido?: string }, contenido?: string }[]) => page.map((p) => {
            if (p.id === id) {
              if (p.referencia) return { ...p, referencia: { ...p.referencia, contenido } }
              return { ...p, contenido }
            }
            return p
          }))
        }
      })
      setEditandoId(null)
      setEditContenido('')
      return { prevFeed }
    },
    onError: (err, variables, context) => {
      if (context?.prevFeed) queryClient.setQueryData(['feed'], context.prevFeed)
      alert('Error al guardar los cambios')
    }
  })

  const eliminarMutation = useMutation({
    mutationFn: async ({ id, tipo }: { id: string, tipo: string }) => {
      await feedApi.eliminarItemFeed(tipo === 'resena' ? 'resena' : 'publicacion', id)
    },
    onSuccess: (data, variables) => {
      queryClient.setQueryData(['feed'], (old: { pages: { id: string }[][] } | undefined) => {
        if (!old) return old
        return {
          ...old,
          pages: old.pages.map((page: { id: string }[]) => page.filter(e => e.id !== variables.id))
        }
      })
    },
    onError: () => alert('Error al eliminar')
  })

  const handleVote = (publicacionId: string, opcionId: string) => {
    votarMutation.mutate({ publicacionId, opcionId })
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (!target.closest(`.${styles.dropdown}`) && !target.closest(`.${styles.btnMore}`)) {
        setMenuAbiertoId(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const guardarEdicion = (id: string, nuevoContenido: string, tipo: string) => {
    if (tipo !== 'resena' && tipo !== 'lista_update') {
      editarMutation.mutate({ id, contenido: nuevoContenido })
    }
  }

  const handleEliminarConfirmed = () => {
    if (!itemToDelete) return
    const { id, tipo } = itemToDelete
    eliminarMutation.mutate({ id, tipo })
    setItemToDelete(null)
  }

  // Denuncia: abre la pantalla de reportes en vez de un prompt del navegador
  const [denunciando, setDenunciando] = useState<{ id: string, tipo: 'RESENA' | 'PUBLICACION' } | null>(null)

  const reportar = (entrada: { id: string, tipo: string, resena?: unknown }) => {
    // Las reseñas que vienen directas del feed usan el id de la reseña; el resto son publicaciones
    const esResena = entrada.tipo === 'resena' && !entrada.resena
    setDenunciando({ id: entrada.id, tipo: esResena ? 'RESENA' : 'PUBLICACION' })
  }

  return (
    <Layout>
      <ErrorBoundary>
        <div className={styles.wrap}>
        <div className={styles.layout}>

          {/* Feed principal */}
          <div className={styles.feedCol}>
            
            <h2 className={styles.titulo}>Actividad reciente</h2>
            
            {usuario && (
              <>
                <ComposerTrigger onClick={() => setModalAbierto(true)} />
                {modalAbierto && (
                  <ReviewModal
                    onClose={() => setModalAbierto(false)}
                    onSaved={(resultado) => {
                      setModalAbierto(false)
                      queryClient.setQueryData(['feed'], (old: { pages: OptimisticFeedItem[][] } | undefined) => {
                        if (!old) return old
                        const newPages = [...old.pages]
                        if (newPages.length > 0) {
                          const resData = resultado as {
                            id?: string
                            esResena?: boolean
                            tipo?: string
                            tema?: string
                            contenido?: string
                            opciones?: FeedOpcionEncuesta[]
                            imagenUrl?: string
                            animeId?: string
                            calificacion?: number
                            contieneSpoiler?: boolean
                            etiquetas?: string[]
                            esPublica?: boolean
                            anime?: {
                              titulo?: string
                              imagenUrl?: string
                              externalId?: string
                            }
                          };
                          // Una reseña privada no sale en el feed
                          if (resData.esResena && resData.esPublica === false) return old
                          const isResena = resData.esResena
                          const actorFields = {
                            actorUsername: usuario?.username || (usuario as { user_metadata?: { username?: string } })?.user_metadata?.username,
                            actorNombre: usuario?.nombreDisplay || (usuario as { user_metadata?: { nombreDisplay?: string } })?.user_metadata?.nombreDisplay,
                            actorAvatar: usuario?.avatarUrl || (usuario as { user_metadata?: { avatar_url?: string } })?.user_metadata?.avatar_url,
                            actorMarco: usuario?.marcoUrl || (usuario as { user_metadata?: { marcoUrl?: string } })?.user_metadata?.marcoUrl,
                          }
                          const newEntry: OptimisticFeedItem = isResena
                            ? {
                                id: resData.id ?? `tmp-${Date.now()}`,
                                tipo: 'resena',
                                totalLikes: 0,
                                totalComentarios: 0,
                                creadoEn: new Date().toISOString(),
                                animeTitulo: resData.anime?.titulo,
                                externalId: resData.anime?.externalId ?? resData.animeId,
                                animeImagen: resData.anime?.imagenUrl,
                                // Sin esto la reseña recién publicada salía sin texto ni estrellas
                                contenido: resData.contenido,
                                calificacion: resData.calificacion,
                                contieneSpoiler: resData.contieneSpoiler,
                                etiquetas: resData.etiquetas,
                                ...actorFields,
                              }
                            : {
                                id: resData.id ?? `tmp-${Date.now()}`,
                                tipo: resData.tipo || 'publicacion',
                                totalLikes: 0,
                                totalComentarios: 0,
                                creadoEn: new Date().toISOString(),
                                contenido: resData.contenido,
                                imagenUrl: resData.imagenUrl,
                                opciones: resData.opciones,
                                referencia: {
                                  tema: resData.tema,
                                  contenido: resData.contenido,
                                  opciones: resData.opciones,
                                  imagenUrl: resData.imagenUrl
                                },
                                ...actorFields,
                              };
                          newPages[0] = [newEntry, ...newPages[0]]
                        }
                        return { ...old, pages: newPages }
                      })
                    }}
                  />
                )}
              </>
            )}

            {cargando ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className={styles.skeleton} />
              ))
            ) : feed.length === 0 ? (
              <div className={styles.vacio}>
                <h3 className={styles.vacioTexto} style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Tu Feed está vacío</h3>
                <p className={styles.vacioSub} style={{ fontSize: '1.1rem', maxWidth: '400px', lineHeight: '1.5' }}>
                  ¡Sigue a tus amigos, únete a comunidades y haz tus reseñas para llenarlo de contenido!
                </p>
              </div>
            ) : (
              feed.map((entrada) => {
                return (
                  <PostCard
                    key={entrada.id}
                    entrada={entrada}
                    usuario={usuario}
                    editandoId={editandoId}
                    editContenido={editContenido}
                    setEditContenido={setEditContenido}
                    guardarEdicion={guardarEdicion}
                    setEditandoId={setEditandoId}
                    menuAbiertoId={menuAbiertoId}
                    setMenuAbiertoId={setMenuAbiertoId}
                    setItemToDelete={setItemToDelete}
                    reportar={reportar}
                    setEditingResena={setEditingResena}
                    handleVote={handleVote}
                    queryClient={queryClient}
                    SpoilerText={SpoilerText}
                  />
                )
              })
            )}

            {!cargando && feed.length > 0 && hasNextPage && (
              <button className={styles.btnCargarMas} onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
                {isFetchingNextPage ? 'Cargando...' : 'Cargar más'}
              </button>
            )}
          </div>

          <aside className={styles.sidebarCol}>
            <SuggestedUsers forceLoading={cargando} />
            <NewsSection title="Noticias en Tendencia" compact={true} forceLoading={cargando} />
          </aside>
        </div>
        </div>
      </ErrorBoundary>
      
      <ReportarModal
        isOpen={!!denunciando}
        onClose={() => setDenunciando(null)}
        tipoContenido={denunciando?.tipo ?? 'PUBLICACION'}
        contenidoId={denunciando?.id}
      />

      {editingResena && (
        <ReviewModal
          resenaToEdit={editingResena}
          onClose={() => setEditingResena(null)}
          onSaved={(res) => {
            queryClient.setQueryData(['feed'], (old: { pages: Record<string, unknown>[][] } | undefined) => {
              if (!old) return old
              return {
                ...old,
                pages: old.pages.map((page: Record<string, unknown>[]) => page.map((p: Record<string, unknown>) => {
                  const r = res as { id: string }
                  if (p.referenciaId === r.id) return { ...p, referencia: res }
                  if (p.id === r.id) return { ...p, ...r }
                  return p
                }))
              }
            })
            setEditingResena(null)
          }}
        />
      )}

      {itemToDelete && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h3 className={styles.modalTitle}>¿Seguro que quieres eliminar esto?</h3>
            <p className={styles.modalText}>Esta acción no se puede deshacer.</p>
            <div className={styles.modalActions}>
              <button className={styles.modalBtnCancel} onClick={() => setItemToDelete(null)}>Cancelar</button>
              <button className={styles.modalBtnDelete} onClick={handleEliminarConfirmed}>Eliminar</button>
            </div>
          </div>
        </div>
      )}

    </Layout>
  )
}
