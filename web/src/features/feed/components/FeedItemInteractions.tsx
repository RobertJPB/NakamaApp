import React, { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Heart, MessageSquare, Trash2, Flag, MoreHorizontal } from 'lucide-react'
import styles from './FeedItemInteractions.module.css'
import { feedApi } from '../api'
import { useAuth } from '../../../hooks/useAuth'
import { ReportarModal } from '../../../components/shared/ReportarModal'

interface Comentario {
  id: string
  contenido: string
  padreId?: string | null
  creadoEn: string
  totalLikes?: number
  hasLiked?: boolean
  usuario?: {
    id: string
    username: string
    nombreDisplay?: string
    avatarUrl?: string
    marcoUrl?: string
  }
  respuestas?: Comentario[]
}

interface FeedItemInteractionsProps {
  itemId: string
  tipo: string
  isOwner: boolean
  initialLikes: number
  initialHasLiked: boolean
  initialCommentsCount: number
  initialComments?: Comentario[]
  hasMoreComments?: boolean
  hideCommentPreview?: boolean
  onDeleted: (id: string) => void
}

// Líneas de hilo estilo Reddit: primer nivel neutro, niveles profundos con colores suaves (sin verde)
const THREAD_COLORS = ['#5f8cd6', '#a07ad9', '#d9a25f', '#d97a7a', '#5fa8a0']

export const FeedItemInteractions: React.FC<FeedItemInteractionsProps> = ({
  itemId,
  tipo,
  initialLikes,
  initialHasLiked,
  initialCommentsCount,
  initialComments,
  hasMoreComments,
  hideCommentPreview = false,
  onDeleted
}) => {
  const { usuario } = useAuth()
  const queryClient = useQueryClient()

  // Al comentar o borrar, el feed y las comunidades guardan una copia con los comentarios:
  // se marcan como desactualizadas para que no muestren el comentario viejo al volver.
  const refrescarListas = () => {
    queryClient.invalidateQueries({ queryKey: ['feed'] })
    queryClient.invalidateQueries({ queryKey: ['comunidad-publicaciones'] })
    queryClient.invalidateQueries({ queryKey: ['comentarios', tipo, itemId] })
  }
  const [likes, setLikes] = useState(initialLikes || 0)
  const [hasLiked, setHasLiked] = useState(initialHasLiked || false)
  const [commentsCount, setCommentsCount] = useState(initialCommentsCount || (initialComments ? initialComments.length : 0))
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState<Comentario[]>(initialComments || [])
  const [newComment, setNewComment] = useState('')
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Los comentarios iniciales (máx 3 raíces) vienen ya en el payload del feed
  // No hacemos pre-fetch; solo cargamos el resto si el usuario expande

  const { data: remoteComments, isFetching: loadingComments } = useQuery({
    queryKey: ['comentarios', tipo, itemId],
    queryFn: async () => {
      return feedApi.getComentarios(tipo, itemId)
    },
    enabled: showComments && hasMoreComments,
    staleTime: Infinity
  })

  useEffect(() => {
    if (remoteComments) {
      setComments(remoteComments)
    }
  }, [remoteComments])

  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')

  const likeMutation = useMutation({
    mutationFn: async () => {
      return feedApi.toggleLike(tipo, itemId)
    },
    onMutate: async () => {
      setHasLiked(!hasLiked)
      setLikes(prev => Math.max(0, hasLiked ? prev - 1 : prev + 1))
    },
    onError: () => {
      setHasLiked(hasLiked)
      setLikes(likes)
    },
    onSuccess: (data) => {
      setHasLiked(data.accion === 'liked')
    }
  })

  const handleLike = () => likeMutation.mutate()

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await feedApi.eliminarItemFeed(tipo, itemId)
    },
    onSuccess: () => {
      setShowConfirmDelete(false)
      onDeleted(itemId)
    },
    onError: () => {
      alert('Error al eliminar el elemento. Refresca la página.')
    }
  })

  const handleDelete = () => deleteMutation.mutate()

  // Antes solo mostraba "Reporte enviado" sin mandar nada; ahora abre la pantalla de denuncia
  const [comentarioDenunciado, setComentarioDenunciado] = useState<{ id: string, autorId?: string } | null>(null)

  const toggleComments = () => {
    setShowComments(!showComments)
  }

  const commentMutation = useMutation({
    mutationFn: async ({ content, padreId }: { content: string, padreId: string | null }) => {
      const resData = await feedApi.crearComentario(tipo, itemId, content, padreId ?? undefined)
      return { resData, padreId }
    },
    onMutate: async ({ content, padreId }) => {
      const tempId = `temp-${Date.now()}`
      const tempComment: Comentario = {
        id: tempId,
        contenido: content,
        padreId: padreId,
        creadoEn: new Date().toISOString(),
        usuario: usuario ? {
          id: usuario.id,
          username: usuario.username,
          nombreDisplay: usuario.nombreDisplay ?? usuario.username,
          avatarUrl: usuario.avatarUrl || undefined,
          marcoUrl: usuario.marcoUrl || undefined,
        } : undefined,
      }
      setComments(prev => [...prev, tempComment])
      setCommentsCount(prev => prev + 1)
      if (padreId) {
        setReplyText('')
        setReplyingTo(null)
      } else {
        setNewComment('')
      }
      return { tempId, backupText: content, padreId }
    },
    onSuccess: ({ resData }, variables, context) => {
      if (context?.tempId) {
        setComments(prev => prev.map(c => c.id === context.tempId ? resData : c))
      }

      refrescarListas()
    },
    onError: (_err, variables, context) => {
      if (context?.tempId) {
        setComments(prev => prev.filter(c => c.id !== context.tempId))
        setCommentsCount(prev => Math.max(0, prev - 1))
      }
      if (context?.padreId) {
        setReplyText(context?.backupText || '')
        setReplyingTo(context?.padreId)
      } else {
        setNewComment(context?.backupText || '')
      }
    }
  })

  const submitComment = (e: React.FormEvent, padreId: string | null = null) => {
    e.preventDefault()
    const content = padreId ? replyText : newComment
    if (!content.trim()) return
    commentMutation.mutate({ content, padreId })
  }

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      await feedApi.eliminarComentario(tipo, itemId, commentId)
      return commentId
    },
    onSuccess: (commentId) => {
      setComments(prev => prev.filter(c => c.id !== commentId))
      setCommentsCount(prev => Math.max(0, prev - 1))
      refrescarListas()
    },
    onError: () => {
      alert('Error al eliminar comentario')
    }
  })

  // "Me gusta" en comentarios: se marca al instante y se corrige con lo que diga el servidor
  const cambiarLikeLocal = (commentId: string, cambio: (c: Comentario) => Partial<Comentario>) =>
    setComments(prev => prev.map(c => c.id === commentId ? { ...c, ...cambio(c) } : c))

  const likeComentarioMutation = useMutation({
    mutationFn: (commentId: string) => feedApi.toggleLikeComentario(tipo, itemId, commentId),
    onMutate: (commentId) => {
      const previo = comments.find(c => c.id === commentId)
      cambiarLikeLocal(commentId, c => ({
        hasLiked: !c.hasLiked,
        totalLikes: Math.max(0, (c.totalLikes || 0) + (c.hasLiked ? -1 : 1)),
      }))
      return { previo }
    },
    onSuccess: (res, commentId) => {
      cambiarLikeLocal(commentId, () => ({ hasLiked: res.accion === 'liked', totalLikes: res.totalLikes }))
    },
    onError: (_err, commentId, ctx) => {
      const previo = ctx?.previo
      if (previo) cambiarLikeLocal(commentId, () => ({ hasLiked: previo.hasLiked, totalLikes: previo.totalLikes }))
    },
  })

  const handleDeleteComment = (commentId: string) => {
    deleteCommentMutation.mutate(commentId)
  }

  // Organizar comentarios en árbol
  const commentTree = React.useMemo(() => {
    const map = new Map<string, Comentario>()
    comments.forEach(c => {
      map.set(c.id, { ...c, respuestas: [] })
    })
    const roots: Comentario[] = []
    map.forEach(c => {
      if (c.padreId && map.has(c.padreId)) {
        map.get(c.padreId)?.respuestas?.push(c)
      } else {
        roots.push(c)
      }
    })
    return roots
  }, [comments])

  const renderCommentNode = (c: Comentario, depth = 0) => {
    const isReplying = replyingTo === c.id
    const spineColor = depth === 0 ? undefined : THREAD_COLORS[(depth - 1) % THREAD_COLORS.length]

    return (
      <div key={c.id} className={styles.commentNode} style={{ '--thread-color': spineColor } as React.CSSProperties}>
        <div className={styles.comment}>
          <div className={styles.commentAvatarWrap}>
            <img src={c.usuario?.avatarUrl || `https://ui-avatars.com/api/?name=${c.usuario?.username}`} alt="avatar" className={styles.commentAvatar} />
            {c.usuario?.marcoUrl && (
              <img src={c.usuario.marcoUrl} alt="Marco" className={styles.commentMarco} />
            )}
          </div>
          <div className={styles.commentBody}>
            <div className={styles.commentHeader}>
              <div className={styles.commentMeta}>
                <span className={styles.commentUsername}>{c.usuario?.nombreDisplay || c.usuario?.username}</span>
                <span className={styles.commentDate}>
                  {new Date(c.creadoEn).toLocaleDateString('es-DO', { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' })}
                </span>
              </div>
              
              {!!usuario && (
                <div className={styles.menuWrap} ref={openMenuId === c.id ? menuRef : null}>
                  <button className={styles.btnMore} onClick={() => setOpenMenuId(openMenuId === c.id ? null : c.id)} title="Opciones">
                    <MoreHorizontal size={14} />
                  </button>
                  {openMenuId === c.id && (
                    <div className={styles.dropdown}>
                      {c.usuario?.id === usuario.id && (
                        <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { setOpenMenuId(null); setCommentToDelete(c.id); }}>
                          <Trash2 size={14} /> Eliminar
                        </button>
                      )}
                      {c.usuario?.id !== usuario.id && (
                        <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { setOpenMenuId(null); setComentarioDenunciado({ id: c.id, autorId: c.usuario?.id }); }}>
                          <Flag size={14} /> Denunciar
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className={styles.commentText}>{c.contenido}</div>
            
            <div className={styles.commentActionsGroup}>
              <button
                className={styles.commentActionBtn}
                title={c.hasLiked ? 'Quitar me gusta' : 'Me gusta'}
                aria-pressed={!!c.hasLiked}
                onClick={() => {
                  if (!usuario || c.id.startsWith('temp-') || likeComentarioMutation.isPending) return
                  likeComentarioMutation.mutate(c.id)
                }}
                style={c.hasLiked ? { color: '#f04747' } : undefined}
              >
                <Heart size={14} fill={c.hasLiked ? 'currentColor' : 'none'} /> <span>{c.totalLikes || 0}</span>
              </button>
              <button className={styles.commentActionBtn} title="Responder" onClick={() => {
                setReplyingTo(isReplying ? null : c.id)
                setReplyText('')
              }}>
                <MessageSquare size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Input para responder */}
        {isReplying && (
          <form onSubmit={(e) => submitComment(e, c.id)} className={styles.replyForm}>
            <input 
              type="text" 
              placeholder={`Responde a ${c.usuario?.nombreDisplay || c.usuario?.username}...`}
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              className={styles.commentInput}
              autoFocus
            />
            <button type="submit" className={styles.commentSubmit} disabled={!replyText.trim()}>
              Responder
            </button>
            <button type="button" className={styles.cancelReplyBtn} onClick={() => setReplyingTo(null)}>
              Cancelar
            </button>
          </form>
        )}

        {/* Hijos recursively */}
        {c.respuestas && c.respuestas.length > 0 && (
          <div className={styles.repliesContainer} style={{ '--thread-color': THREAD_COLORS[depth % THREAD_COLORS.length] } as React.CSSProperties}>
            {c.respuestas.map((r: Comentario) => renderCommentNode(r, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`${styles.container} feedItemInteractions`}>
      <ReportarModal
        isOpen={!!comentarioDenunciado}
        onClose={() => setComentarioDenunciado(null)}
        tipoContenido="COMENTARIO"
        contenidoId={comentarioDenunciado?.id}
        reportadoId={comentarioDenunciado?.autorId}
      />
      <div className={styles.actionBar}>
        <button 
          className={`${styles.actionBtn} ${hasLiked ? styles.liked : ''}`} 
          onClick={handleLike}
        >
          <Heart size={18} fill={hasLiked ? "currentColor" : "none"} />
          <span>{likes}</span>
        </button>

        <button className={styles.actionBtn} onClick={toggleComments}>
          <MessageSquare size={18} />
          <span>{commentsCount}</span>
        </button>
      </div>

      {!showComments && !hideCommentPreview && commentTree.length > 0 && (
        <div className={`${styles.commentsSection} ${styles.hasThread}`} style={{ borderTop: 'none', paddingTop: '12px', marginTop: '4px' }}>
          <div className={styles.commentsList}>
            {commentTree.slice(0, 2).map(c => renderCommentNode(c))}
          </div>
          {hasMoreComments && (
            <button 
              onClick={toggleComments}
              style={{ background: 'none', border: 'none', color: 'var(--color-texto-muted)', fontSize: '13px', cursor: 'pointer', marginTop: '8px', padding: 0 }}
            >
              Ver todos los comentarios ({initialCommentsCount})...
            </button>
          )}
        </div>
      )}

      {showComments && (
        <div className={`${styles.commentsSection} ${comments.length > 0 ? styles.hasThread : ''}`}>
          {loadingComments ? (
            <div className={styles.loading}>Cargando comentarios...</div>
          ) : (
            <div className={styles.commentsList}>
              {commentTree.map(c => renderCommentNode(c))}
              {comments.length === 0 && <div className={styles.noComments}>Aún no hay comentarios.</div>}
            </div>
          )}

          <form onSubmit={(e) => submitComment(e, null)} className={styles.commentForm}>
            <input 
              type="text" 
              placeholder="Escribe un comentario..." 
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
              className={styles.commentInput}
            />
            <button type="submit" className={styles.commentSubmit} disabled={!newComment.trim()}>
              Enviar
            </button>
          </form>
        </div>
      )}

      {showConfirmDelete && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h3 className={styles.modalTitle}>¿Seguro que quieres eliminar esto?</h3>
            <p className={styles.modalText}>Esta acción no se puede deshacer.</p>
            <div className={styles.modalActions}>
              <button className={styles.modalBtnCancel} onClick={() => setShowConfirmDelete(false)}>Cancelar</button>
              <button className={styles.modalBtnDelete} onClick={handleDelete}>Eliminar</button>
            </div>
          </div>
        </div>
      )}

      {commentToDelete && (
        <div role="button" tabIndex={0} className={styles.modalOverlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => setCommentToDelete(null)}>
          <div role="button" tabIndex={0} className={styles.modalContent} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>¿Eliminar este comentario?</h3>
            <p className={styles.modalText}>Esta acción no se puede deshacer.</p>
            <div className={styles.modalActions}>
              <button className={styles.modalBtnCancel} onClick={() => setCommentToDelete(null)}>Cancelar</button>
              <button
                className={styles.modalBtnDelete}
                onClick={() => {
                  const id = commentToDelete
                  setCommentToDelete(null)
                  handleDeleteComment(id)
                }}
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
