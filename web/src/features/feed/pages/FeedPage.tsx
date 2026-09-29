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
import { Star, StarHalf, MoreHorizontal, Pencil, Trash2, Flag, Lock } from 'lucide-react'

const TIPO_LABEL: Record<string, { emoji: string; texto: string }> = {
  resena:       { emoji: '', texto: 'dejó una reseña de' },
  resena_personaje: { emoji: '', texto: 'dejó una reseña del personaje' },
  lista_update: { emoji: '📋', texto: 'actualizó su lista:' },
  texto:        { emoji: '', texto: 'publicó' },
  encuesta:     { emoji: '', texto: 'creó una encuesta' },
  coleccion:    { emoji: '📚', texto: 'creó una colección:' },
}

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
                const tipo = TIPO_LABEL[entrada.tipo] ?? { emoji: '•', texto: 'hizo algo en' }
                return (
                  <article 
                    key={entrada.id} 
                    className={styles.entrada}
                  >
                    <div className={styles.entradaAvatarWrap}>
                      <Link to={`/perfil/${entrada.actorUsername}`} className={styles.entradaAvatarLink} aria-label={`Perfil de @${entrada.actorUsername}`}>
                        <div className={styles.entradaAvatar}>
                          {entrada.actorAvatar
                            ? <img src={entrada.actorAvatar} alt={entrada.actorUsername} loading="lazy" />
                            : <span>{entrada.actorUsername?.[0]?.toUpperCase()}</span>
                          }
                        </div>
                      </Link>
                      {entrada.actorMarco && (
                        <img src={entrada.actorMarco} alt="Marco" className={styles.marcoOverlay} />
                      )}
                    </div>
                    <div className={styles.entradaContenido}>
                      <p className={styles.entradaTexto}>
                        <Link to={`/perfil/${entrada.actorUsername}`} className={styles.entradaUsuario}>
                          @{entrada.actorUsername}
                        </Link>
                        {' '}<span className={styles.entradaAccion}>
                          {tipo.emoji} {tipo.texto}
                          {entrada.comunidadNombre && entrada.comunidadId ? (
                            <>{' '}<Link to={`/comunidades/${entrada.comunidadId}`} className={styles.entradaAnime} onClick={e => e.stopPropagation()}>{entrada.comunidadNombre}</Link></>
                          ) : ''}
                        </span>{' '}
                        {entrada.tipo === 'resena_personaje' && entrada.resenaPersonaje && (
                          <>
                            <strong>{entrada.resenaPersonaje.personajeNombre}</strong> (
                            <Link to={`/anime/${entrada.resenaPersonaje.externalId}`} className={styles.entradaAnime}>
                              {entrada.resenaPersonaje.animeTitulo}
                            </Link>
                            )
                          </>
                        )}
                        {entrada.tipo !== 'resena_personaje' && entrada.animeTitulo && (
                          <Link to={`/anime/${entrada.externalId}`} className={styles.entradaAnime}>
                            {entrada.animeTitulo}
                          </Link>
                        )}
                        {entrada.esPublica === false && (
                          <span className={styles.badgePrivada} title="Reseña privada">
                            <Lock size={11} />
                          </span>
                        )}
                      </p>

                      {/* Detalle según tipo */}
                      {(entrada.tipo === 'resena' || entrada.tipo === 'resena_personaje') && (
                        <div className={styles.entradaDetalle}>
                          {entrada.contenido && <SpoilerText contenido={entrada.contenido} contieneSpoiler={entrada.contieneSpoiler} />}
                          {entrada.etiquetas && entrada.etiquetas.length > 0 && (
                            <div className={styles.etiquetasWrap}>
                              {entrada.etiquetas.map((tag: string, i: number) => (
                                <span key={i} className={styles.etiqueta}>{tag}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {(entrada.tipo === 'texto' || entrada.tipo === 'encuesta') && (
                        <div className={styles.entradaDetalle}>
                          {entrada.referencia?.tema && (
                            <strong className={styles.entradaTema}>{entrada.referencia.tema}</strong>
                          )}
                          {(entrada.titulo || entrada.referencia?.titulo) && (
                            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 800 }}>
                              {entrada.titulo || entrada.referencia?.titulo}
                            </h3>
                          )}
                          {editandoId === entrada.id ? (
                            <div className={styles.inlineEditWrap}>
                              <textarea
                                value={editContenido}
                                onChange={e => setEditContenido(e.target.value)}
                                className={styles.inlineEditTextarea}
                                autoFocus
                              />
                              <div className={styles.inlineEditActions}>
                                <button className={styles.inlineEditSave} onClick={() => guardarEdicion(entrada.id, editContenido, entrada.tipo)}>Guardar</button>
                                <button className={styles.inlineEditCancel} onClick={() => setEditandoId(null)}>Cancelar</button>
                              </div>
                            </div>
                          ) : (
                            <SpoilerText 
                              contenido={entrada.referencia?.contenido || entrada.contenido} 
                              contieneSpoiler={entrada.contieneSpoiler} 
                            />
                          )}
                          
                          {(entrada.imagenUrl || entrada.referencia?.imagenUrl) && (
                            <div className={styles.postImageContainer} style={{ marginTop: '12px', borderRadius: '8px', overflow: 'hidden' }}>
                              <img 
                                src={entrada.imagenUrl || entrada.referencia?.imagenUrl} 
                                alt="Imagen de la publicación" 
                                style={{ width: '100%', maxHeight: '400px', objectFit: 'cover' }}
                              />
                            </div>
                          )}

                          {entrada.tipo === 'encuesta' && (entrada.referencia?.opciones || entrada.opciones) && (
                            <div className={styles.encuestaContainer} style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '450px' }}>
                              {(() => {
                                const opciones = entrada.referencia?.opciones || entrada.opciones;
                                const pollHasVoted = opciones.some((o: any) => o.hasVoted);
                                return opciones.map((o: any) => {
                                  const isVoted = o.hasVoted;
                                  return (
                                    <button
                                      key={o.id || o.texto}
                                      className={styles.encuestaOpcion}
                                      onClick={() => handleVote(entrada.id, o.id)}
                                      style={{
                                        padding: '10px',
                                        borderRadius: '8px',
                                        border: `1px solid ${isVoted ? '#cc8400' : 'transparent'}`,
                                        background: isVoted ? '#cc8400' : 'var(--color-surface-2)',
                                        color: isVoted ? '#ffffff' : 'var(--color-texto)',
                                        cursor: 'pointer',
                                        textAlign: 'left',
                                        transition: 'all 0.2s',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center'
                                      }}
                                      onMouseEnter={(e) => { if (!isVoted) e.currentTarget.style.borderColor = 'var(--color-acento)' }}
                                      onMouseLeave={(e) => { if (!isVoted) e.currentTarget.style.borderColor = 'transparent' }}
                                    >
                                      <span>{o.texto}</span>
                                      <span style={{ fontSize: '12px', opacity: 0.8 }}>{o.votos} {o.votos === 1 ? 'voto' : 'votos'}</span>
                                    </button>
                                  )
                                })
                              })()}
                            </div>
                          )}
                        </div>
                      )}

                      {entrada.tipo === 'lista_update' && entrada.estadoLista && (
                        <span className={`${styles.entradaEstado} ${styles[entrada.estadoLista]}`}>
                          {entrada.estadoLista.replace('_', ' ')}
                        </span>
                      )}

                      <p className={styles.entradaFecha}>
                        {new Date(entrada.creadoEn).toLocaleDateString('es-DO', {
                          year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                        {entrada.tipo === 'resena' && entrada.fechaVisto && (
                          <span className={styles.badgeVisto}>
                            Visto en: {new Date(entrada.fechaVisto).toLocaleDateString('es-DO')}
                          </span>
                        )}
                      </p>

                      {(entrada.tipo === 'resena' || entrada.tipo === 'texto' || entrada.tipo === 'encuesta' || entrada.tipo === 'resena_personaje') && (
                        <FeedItemInteractions
                          itemId={entrada.id}
                          tipo={entrada.tipo === 'resena' ? 'resena' : 'publicacion'}
                          isOwner={usuario?.username === entrada.actorUsername}
                          initialLikes={entrada.totalLikes || 0}
                          initialHasLiked={entrada.hasLiked || false}
                          initialCommentsCount={entrada.totalComentarios || 0}
                          initialComments={entrada.comentarios}
                          hasMoreComments={entrada.hasMoreComments || false}
                          onDeleted={(id) => {
                            queryClient.setQueryData(['feed'], (old: any) => {
                              if (!old) return old
                              return {
                                ...old,
                                pages: old.pages.map((page: any[]) => page.filter(e => e.id !== id))
                              }
                            })
                          }}
                        />
                      )}
                    </div>

                    {(entrada.animeImagen || (entrada.tipo === 'resena' && entrada.calificacion) || (entrada.tipo === 'resena_personaje' && entrada.resenaPersonaje?.calificacion)) && (
                      <div className={styles.entradaMedia}>
                        {entrada.tipo === 'resena_personaje' && entrada.resenaPersonaje?.personajeImagen ? (
                          <Link to={`/anime/${entrada.resenaPersonaje.externalId}`} className={styles.entradaThumb}>
                            <img src={entrada.resenaPersonaje.personajeImagen} alt={entrada.resenaPersonaje.personajeNombre} loading="lazy" />
                          </Link>
                        ) : entrada.animeImagen && (
                          <Link to={`/anime/${entrada.externalId}`} className={styles.entradaThumb}>
                            <img src={entrada.animeImagen} alt={entrada.animeTitulo} loading="lazy" />
                          </Link>
                        )}
                        
                        {(entrada.tipo === 'resena' || entrada.tipo === 'resena_personaje') && (entrada.calificacion || entrada.resenaPersonaje?.calificacion) && (
                          <div className={styles.entradaRatingBox}>
                            <span className={styles.entradaEstrellas} style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                              {Array.from({ length: 5 }).map((_, i) => {
                                const val = ((entrada.calificacion || entrada.resenaPersonaje?.calificacion) / 10) * 5
                                if (val >= i + 1) return <Star key={i} size={14} fill="currentColor" strokeWidth={0} />
                                if (val >= i + 0.5) return <StarHalf key={i} size={14} fill="currentColor" strokeWidth={0} />
                                return <Star key={i} size={14} fill="#4b5563" strokeWidth={0} />
                              })}
                            </span>
                            <span className={styles.entradaCalificacionNum}>{entrada.calificacion || entrada.resenaPersonaje?.calificacion}/10</span>
                          </div>
                        )}
                      </div>
                    )}

                    {!!usuario && (
                      <div className={styles.menuWrapAbsolute}>
                        <button className={styles.btnMore} onClick={() => setMenuAbiertoId(menuAbiertoId === entrada.id ? null : entrada.id)} title="Opciones">
                          <MoreHorizontal size={14} />
                        </button>
                        {menuAbiertoId === entrada.id && (
                          <div className={styles.dropdown}>
                            {entrada.actorUsername === (usuario.username || usuario.user_metadata?.username) && (
                              <>
                                <button className={styles.dropdownItem} onClick={() => { 
                                  setMenuAbiertoId(null); 
                                  if (entrada.tipo === 'resena') {
                                    setEditingResena(entrada.referencia || entrada)
                                  } else {
                                    setEditandoId(entrada.id)
                                    setEditContenido(entrada.referencia?.contenido || entrada.contenido || '')
                                  }
                                }}>
                                  <Pencil size={14} /> Editar
                                </button>
                                <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { 
                                  setMenuAbiertoId(null); 
                                  setItemToDelete({ id: entrada.id, tipo: entrada.tipo });
                                }}>
                                  <Trash2 size={14} /> Eliminar
                                </button>
                                <div className={styles.dropdownSeparator} />
                              </>
                            )}
                            <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { setMenuAbiertoId(null); reportar(entrada.id) }}>
                              <Flag size={14} /> Denunciar
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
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
