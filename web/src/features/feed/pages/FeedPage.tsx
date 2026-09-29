import React, { useEffect, useRef, useState } from 'react'
import { Layout }   from '../../../components/shared/Layout'
import { Link, useNavigate }     from 'react-router-dom'
import { api } from '../../../lib/axios'
import { useAuthStore } from '../../../store/authStore'
import { ComposerTrigger } from '../components/ComposerTrigger'
import { ReviewModal } from '../../anime/components/ReviewModal'
import { FeedItemInteractions } from '../components/FeedItemInteractions'
import { NewsSection } from '../components/NewsSection'
import { SuggestedUsers } from '../components/SuggestedUsers'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import styles       from './FeedPage.module.css'
import { PostCard } from '../components/PostCard'
import { ErrorBoundary } from '../../../components/shared/ErrorBoundary'



const SpoilerText: React.FC<{ contenido: string, contieneSpoiler: boolean }> = ({ contenido, contieneSpoiler }) => {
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

export const FeedPage: React.FC = () => {
  const navigate             = useNavigate()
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
        ? `/api/feed?cursor=${encodeURIComponent(pageParam)}&limit=20` 
        : '/api/feed?limit=20'
      const { data } = await api.get(url)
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
  const [editingResena, setEditingResena] = useState<any>(null)
  
  // Custom modal state for deleting
  const [itemToDelete, setItemToDelete] = useState<{ id: string, tipo: string } | null>(null)

  // Mutations
  const votarMutation = useMutation({
    mutationFn: async ({ opcionId }: { publicacionId: string, opcionId: string }) => {
      await api.post('/api/comunidades/votar-encuesta', { opcionId })
    },
    onMutate: async ({ publicacionId, opcionId }) => {
      await queryClient.cancelQueries({ queryKey: ['feed'] })
      const prevFeed = queryClient.getQueryData(['feed'])

      queryClient.setQueryData(['feed'], (old: any) => {
        if (!old) return old
        return {
          ...old,
          pages: old.pages.map((page: any[]) => page.map((entrada) => {
            if (entrada.id === publicacionId && (entrada.opciones || entrada.referencia?.opciones)) {
              const isRef = !!entrada.referencia?.opciones
              const opts = isRef ? entrada.referencia.opciones : entrada.opciones
              
              const votedOption = opts.find((o: any) => o.hasVoted)
              let accion = 'voted'
              if (votedOption) {
                accion = votedOption.id === opcionId ? 'unvoted' : 'changed'
              }

              const updatedOptions = opts.map((o: any) => {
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
      await api.put(`/api/comunidades/publicaciones/${id}`, { contenido })
    },
    onMutate: async ({ id, contenido }) => {
      await queryClient.cancelQueries({ queryKey: ['feed'] })
      const prevFeed = queryClient.getQueryData(['feed'])

      queryClient.setQueryData(['feed'], (old: any) => {
        if (!old) return old
        return {
          ...old,
          pages: old.pages.map((page: any[]) => page.map((p) => {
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
      await api.delete(`/api/feed/${tipo === 'resena' ? 'resena' : 'publicacion'}/${id}`)
    },
    onSuccess: (data, variables) => {
      queryClient.setQueryData(['feed'], (old: any) => {
        if (!old) return old
        return {
          ...old,
          pages: old.pages.map((page: any[]) => page.filter(e => e.id !== variables.id))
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

  const reportar = (id: string) => {
    const r = window.prompt('Razón de la denuncia (spam, ofensivo, etc):')
    if (r) alert('Denuncia enviada. Gracias por ayudar a mantener la comunidad segura.')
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
                      queryClient.setQueryData(['feed'], (old: any) => {
                        if (!old) return old
                        const newPages = [...old.pages]
                        if (newPages.length > 0) {
                          const isResena = resultado.esResena
                          const base = {
                            ...resultado,
                            actorUsername: usuario?.username || usuario?.user_metadata?.username,
                            actorNombre: usuario?.nombreDisplay || usuario?.user_metadata?.nombreDisplay,
                            actorAvatar: usuario?.avatarUrl || usuario?.user_metadata?.avatar_url,
                            actorMarco: usuario?.marcoUrl || usuario?.user_metadata?.marcoUrl,
                          }
                          const newEntry = isResena 
                            ? {
                                ...base,
                                tipo: 'resena',
                                animeTitulo: resultado.anime?.titulo,
                                externalId: resultado.animeId,
                                animeImagen: resultado.anime?.imagenUrl
                              }
                            : {
                                ...base,
                                tipo: resultado.tipo || 'publicacion',
                                referencia: {
                                  tema: resultado.tema,
                                  contenido: resultado.contenido,
                                  opciones: resultado.opciones,
                                  imagenUrl: resultado.imagenUrl
                                }
                              }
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
              feed.map((entrada: any) => {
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
      </ErrorBoundary>
      
      {editingResena && (
        <ReviewModal
          resenaToEdit={editingResena}
          onClose={() => setEditingResena(null)}
          onSaved={(res) => {
            queryClient.setQueryData(['feed'], (old: any) => {
              if (!old) return old
              return {
                ...old,
                pages: old.pages.map((page: any[]) => page.map((p) => {
                  if (p.referenciaId === res.id) return { ...p, referencia: res }
                  if (p.id === res.id) return { ...p, ...res }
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
