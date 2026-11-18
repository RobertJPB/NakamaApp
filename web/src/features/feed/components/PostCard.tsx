import React from 'react'
import { Link } from 'react-router-dom'
import { MoreHorizontal, Pencil, Trash2, Flag, Lock, Star, StarHalf } from 'lucide-react'
import { FeedItemInteractions } from './FeedItemInteractions'
import type { ReviewModalResenaToEdit } from '../../anime/components/ReviewModal'
import styles from '../pages/FeedPage.module.css'

const TIPO_LABEL: Record<string, { emoji: string; texto: string }> = {
  resena:       { emoji: '', texto: 'dejó una reseña de' },
  resena_personaje: { emoji: '', texto: 'dejó una reseña del personaje' },
  lista_update: { emoji: '📋', texto: 'actualizó su lista:' },
  texto:        { emoji: '', texto: 'publicó' },
  encuesta:     { emoji: '', texto: 'creó una encuesta' },
  coleccion:    { emoji: '📚', texto: 'creó una colección:' },
}

interface PostCardProps {
  entrada: { id: string, tipo: string, actorUsername?: string, actorAvatar?: string, actorMarco?: string, comunidadNombre?: string, comunidadId?: string, resenaPersonaje?: { personajeNombre?: string, externalId?: string, animeTitulo?: string, contenido?: string, personajeImagen?: string, calificacion?: number }, animeTitulo?: string, externalId?: string, esPublica?: boolean, contenido?: string, contieneSpoiler?: boolean, etiquetas?: string[], referencia?: { tema?: string, titulo?: string, contenido?: string, imagenUrl?: string, opciones?: { id: string, texto?: string, votos?: number, hasVoted?: boolean }[] }, titulo?: string, imagenUrl?: string, opciones?: { id: string, texto?: string, votos?: number, hasVoted?: boolean }[], estadoLista?: string, creadoEn: string, fechaVisto?: string, totalLikes?: number, hasLiked?: boolean, totalComentarios?: number, comentarios?: { id: string, contenido: string, creadoEn: string }[], hasMoreComments?: boolean, animeImagen?: string, calificacion?: number }
  usuario: { username?: string, user_metadata?: { username?: string } } | null | undefined
  editandoId: string | null
  editContenido: string
  setEditContenido: (v: string) => void
  guardarEdicion: (id: string, nuevoContenido: string, tipo: string) => void
  setEditandoId: (id: string | null) => void
  menuAbiertoId: string | null
  setMenuAbiertoId: (id: string | null) => void
  setItemToDelete: (val: { id: string, tipo: string }) => void
  reportar: (entrada: { id: string, tipo: string, resena?: unknown }) => void
  setEditingResena: React.Dispatch<React.SetStateAction<ReviewModalResenaToEdit | null>>
  handleVote: (pubId: string, opId: string) => void
  queryClient: { setQueryData: (key: string[], updater: (old: { pages: { id: string }[][] } | undefined) => unknown) => void }
  SpoilerText: React.FC<{ contenido?: string, contieneSpoiler?: boolean }>
}

export const PostCard: React.FC<PostCardProps> = ({
  entrada, usuario, editandoId, editContenido, setEditContenido, guardarEdicion, setEditandoId,
  menuAbiertoId, setMenuAbiertoId, setItemToDelete, reportar, setEditingResena, handleVote, queryClient, SpoilerText
}) => {
  const tipo = TIPO_LABEL[entrada.tipo] ?? { emoji: '•', texto: 'hizo algo en' }
  
  return (
    <article className={styles.entrada}>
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
                  return opciones?.map((o: { id: string, texto?: string, votos?: number, hasVoted?: boolean }) => {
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
            initialComments={entrada.comentarios || []}
            hasMoreComments={entrada.hasMoreComments || false}
            onDeleted={(id) => {
              queryClient.setQueryData(['feed'], (old: { pages: { id: string }[][] } | undefined) => {
                if (!old) return old
                return {
                  ...old,
                  pages: old.pages.map((page: { id: string }[]) => page.filter(e => e.id !== id))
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
                  const val = (((entrada.calificacion || entrada.resenaPersonaje?.calificacion) || 0) / 10) * 5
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
                      // El formulario necesita el anime y los datos de la reseña; solo con el id salía vacío
                      setEditingResena({
                        id: (entrada.referencia as { id?: string })?.id ?? entrada.id,
                        animeTitulo: entrada.animeTitulo,
                        externalId: entrada.externalId,
                        animeImagen: entrada.animeImagen,
                        calificacion: entrada.calificacion,
                        contenido: entrada.contenido,
                        fechaVisto: entrada.fechaVisto,
                        etiquetas: entrada.etiquetas,
                        contieneSpoiler: entrada.contieneSpoiler,
                      })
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
              <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { setMenuAbiertoId(null); reportar(entrada) }}>
                <Flag size={14} /> Denunciar
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  )
}
