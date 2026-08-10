import React, { useState, useRef, useEffect } from 'react'
import { api }             from '../../../lib/axios'
import styles              from './ResenaCard.module.css'
import { Star, StarHalf, Lock } from 'lucide-react'
import { Link }            from 'react-router-dom'
import { FeedItemInteractions } from '../../feed/components/FeedItemInteractions'
import { useAuth } from '../../../hooks/useAuth'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { ReviewModal } from './ReviewModal'

interface ResenaCardProps { resena: any; onDeleted?: (id: string) => void; onUpdated?: (resena: any) => void }

export const ResenaCard: React.FC<ResenaCardProps> = ({ resena: resenaInit, onDeleted, onUpdated }) => {
  const { usuario } = useAuth()
  const [resena, setResena] = useState(resenaInit)
  const [spoiler, setSpoiler] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [showVerMas, setShowVerMas] = useState(false)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [modalEditAbierto, setModalEditAbierto] = useState(false)
  const textRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (!target.closest(`.${styles.dropdown}`) && !target.closest(`.${styles.btnMore}`)) {
        setMenuAbierto(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (textRef.current && !expanded) {
      setShowVerMas(textRef.current.scrollHeight > textRef.current.clientHeight)
    }
  }, [resena.contenido, spoiler])

  const estrellas = Math.round((resena.calificacion / 10) * 5)

  const handleEliminar = async () => {
    if (window.confirm('¿Seguro que deseas eliminar esta reseña?')) {
      try {
        await api.delete(`/api/resenas/${resena.id}`)
        onDeleted?.(resena.id)
      } catch (err) {
        alert('Error al eliminar reseña')
      }
    }
  }

  return (
    <article className={styles.entrada}>
      <div className={styles.entradaAvatarWrap}>
        <div className={styles.entradaAvatar}>
          {resena.usuario?.avatarUrl
            ? <img src={resena.usuario.avatarUrl} alt={resena.usuario.username} />
            : <span>{resena.usuario?.username?.[0]?.toUpperCase()}</span>
          }
        </div>
        {resena.usuario?.marcoUrl && (
          <img src={resena.usuario.marcoUrl} alt="Marco" className={styles.marcoOverlay} />
        )}
      </div>

      <div className={styles.entradaContenido}>
        <div className={styles.entradaHeaderWrap}>
          <p className={styles.entradaTexto}>
            <Link to={`/perfil/${resena.usuario?.username}`} className={styles.entradaUsuario}>
              @{resena.usuario?.username}
            </Link>
            {' '}<span className={styles.entradaAccion}>dejó una reseña de</span>{' '}
            {resena.anime && (
              <Link to={`/anime/${resena.anime.externalId}`} className={styles.entradaAnime}>
                {resena.anime.titulo}
              </Link>
            )}
          </p>
          {resena.esPublica === false && (
            <span className={styles.badgePrivada} title="Reseña privada">
              <Lock size={11} /> Privada
            </span>
          )}
          
          {usuario?.username === resena.usuario?.username && (
            <div className={styles.menuWrapAbsolute}>
              <button className={styles.btnMore} onClick={() => setMenuAbierto(!menuAbierto)}>
                <MoreHorizontal size={18} />
              </button>
              {menuAbierto && (
                <div className={styles.dropdown}>
                  <button className={styles.dropdownItem} onClick={() => { setModalEditAbierto(true); setMenuAbierto(false); }}>
                    <Pencil size={14} /> Editar
                  </button>
                  <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { handleEliminar(); setMenuAbierto(false); }}>
                    <Trash2 size={14} /> Eliminar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className={styles.entradaBody}>
          {/* Imagen + rating flotados a la derecha */}
          <div className={styles.entradaMedia}>
            {resena.anime?.imagenUrl && (
              <Link to={`/anime/${resena.anime?.externalId}`} className={styles.entradaThumb}>
                <img src={resena.anime.imagenUrl} alt={resena.anime.titulo} />
              </Link>
            )}
            <div className={styles.entradaRatingBox} style={{ marginTop: '8px' }}>
              <span className={styles.entradaEstrellas} style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                {Array.from({ length: 5 }).map((_, i) => {
                  const val = (resena.calificacion / 10) * 5
                  if (val >= i + 1) return <Star key={i} size={14} fill="currentColor" strokeWidth={0} />
                  if (val >= i + 0.5) return <StarHalf key={i} size={14} fill="currentColor" strokeWidth={0} />
                  return <Star key={i} size={14} fill="#4b5563" strokeWidth={0} />
                })}
              </span>
              <span className={styles.entradaCalificacion}>{resena.calificacion}/10</span>
            </div>
          </div>

          {/* Texto de la reseña — fluye alrededor de la imagen flotada */}
          {resena.contenido && (
            <div className={styles.entradaDetalle}>
              {resena.contieneSpoiler && !spoiler ? (
                <div className={styles.spoilerWrap}>
                  <p className={styles.spoilerAviso}>⚠ Esta reseña contiene spoilers</p>
                  <button className={styles.spoilerBtn} onClick={() => setSpoiler(true)}>
                    Mostrar de todas formas
                  </button>
                </div>
              ) : (
                <>
                  <p ref={textRef} className={`${styles.entradaResena} ${expanded ? styles.expanded : ''}`}>
                    {resena.contenido}
                  </p>
                  {showVerMas && !expanded && (
                    <button className={styles.verMasTextBtn} onClick={() => setExpanded(true)}>
                      Ver más
                    </button>
                  )}
                </>
              )}
            </div>
          )}
          {/* Etiquetas y fecha — dentro del body para aprovechar espacio junto a la imagen */}
          <div className={styles.entradaMeta}>
            {resena.etiquetas && resena.etiquetas.length > 0 && (
              <div className={styles.etiquetas}>
                {resena.etiquetas.map((t: string) => <span key={t} className={styles.etiqueta}>{t}</span>)}
              </div>
            )}
            <p className={styles.entradaFecha} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>Publicado el {new Date(resena.creadoEn).toLocaleDateString('es-DO', {
                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
              })}</span>
              {resena.editadoEn && <span className={styles.editado}> (editado)</span>}
              {resena.fechaVisto && (
                <span style={{ 
                  background: 'rgba(255, 255, 255, 0.08)', 
                  padding: '2px 6px', 
                  borderRadius: '4px',
                  color: 'var(--color-texto-suave)',
                  fontSize: '11px',
                  border: '1px solid var(--color-borde-suave)'
                }}>
                  Visto en: {new Date(resena.fechaVisto).toLocaleDateString('es-DO')}
                </span>
              )}
            </p>
          </div>
        </div>

        <FeedItemInteractions
          itemId={resena.id}
          tipo="resena"
          isOwner={usuario?.username === resena.usuario?.username}
          initialLikes={resena.totalLikes || 0}
          initialHasLiked={resena.hasLiked || false}
          initialCommentsCount={resena.totalComentarios || 0}
          initialComments={resena.comentarios}
          onDeleted={(id) => onDeleted?.(id)}
        />
      </div>

      {modalEditAbierto && (
        <ReviewModal
          resenaToEdit={resena}
          onClose={() => setModalEditAbierto(false)}
          onSaved={(res) => {
            setModalEditAbierto(false)
            // Actualizar el estado local con los datos actualizados
            const actualizado = {
              ...resena,
              calificacion: res.calificacion ?? resena.calificacion,
              contenido: res.contenido ?? resena.contenido,
              etiquetas: res.etiquetas ?? resena.etiquetas,
              contieneSpoiler: res.contieneSpoiler ?? resena.contieneSpoiler,
              esPublica: res.esPublica ?? resena.esPublica,
              fechaVisto: res.fechaVisto ?? resena.fechaVisto,
              editadoEn: res.editadoEn ?? new Date().toISOString(),
            }
            setResena(actualizado)
            onUpdated?.(actualizado)
          }}
        />
      )}
    </article>
  )
}
