import React, { useState, useRef, useEffect } from 'react'
import { useQueryClient, useMutation } from '@tanstack/react-query'
import { api }             from '../../../lib/axios'
import styles              from './ResenaCard.module.css'
import { Star, StarHalf, Lock, MoreHorizontal, Pencil, Trash2, AlertTriangle } from 'lucide-react'
import { Link }            from 'react-router-dom'
import { getPixelSvgForLogro, sanitizeLogroSvg } from '../../../lib/achievements'
import { FeedItemInteractions } from '../../feed/components/FeedItemInteractions'
import { useAuth } from '../../../hooks/useAuth'
import { ReviewModal } from './ReviewModal'
import { ReportarModal } from '../../../components/shared/ReportarModal'
import DOMPurify from 'dompurify'

export interface Resena {
  id: string
  usuarioId: string
  usuario?: {
    username: string
    avatarUrl?: string
    marcoUrl?: string
    logroDestacado?: { nombre: string; descripcion?: string; imagenUrl?: string; icono?: string }
  }
  anime?: {
    externalId: string
    titulo: string
    imagenUrl?: string
  }
  esPublica?: boolean
  contenido?: string
  contieneSpoiler?: boolean
  etiquetas?: string[]
  creadoEn: string
  editadoEn?: string
  fechaVisto?: string
  calificacion?: number
  totalLikes?: number
  hasLiked?: boolean
  totalComentarios?: number
  comentarios?: { id: string, contenido: string, creadoEn: string, usuario?: { id: string, username: string } }[]
}

interface ResenaCardProps { 
  resena: Resena; 
  onDeleted?: (id: string) => void; 
  onUpdated?: (resena: Resena) => void;
  hideAnimeContext?: boolean;
}

export const ResenaCard: React.FC<ResenaCardProps> = ({ resena: resenaInit, onDeleted, onUpdated, hideAnimeContext }) => {
  const { usuario } = useAuth()
  const [resena, setResena] = useState(resenaInit)
  const [spoiler, setSpoiler] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [showVerMas, setShowVerMas] = useState(false)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [modalEditAbierto, setModalEditAbierto] = useState(false)
  const [modalReporteAbierto, setModalReporteAbierto] = useState(false)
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
  }, [resena.contenido, spoiler, expanded])

  const queryClient = useQueryClient()

  const eliminarMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/api/resenas/${resena.id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries()
      onDeleted?.(resena.id)
    },
    onError: () => alert('Error al eliminar reseña')
  })

  const handleEliminar = () => {
    if (window.confirm('¿Seguro que deseas eliminar esta reseña?')) {
      eliminarMutation.mutate()
    }
  }

  const isOwner = usuario?.username === resena.usuario?.username

  return (
    <article className={styles.entrada}>
      {/* Avatar */}
      <div className={styles.entradaAvatarWrap}>
        <Link to={`/perfil/${resena.usuario?.username}`} className={styles.entradaAvatarLink} aria-label={`Perfil de @${resena.usuario?.username}`}>
          <div className={styles.entradaAvatar}>
            {resena.usuario?.avatarUrl
              ? <img src={resena.usuario.avatarUrl} alt={resena.usuario.username} />
              : <span>{resena.usuario?.username?.[0]?.toUpperCase()}</span>
            }
          </div>
        </Link>
        {resena.usuario?.marcoUrl && (
          <img src={resena.usuario.marcoUrl} alt="Marco" className={styles.marcoOverlay} />
        )}
      </div>

      {/* Contenido principal */}
      <div className={styles.entradaContenido}>
        {/* Header: username + anime */}
        <div className={styles.entradaHeader}>
          <p className={styles.entradaTexto}>
            <Link to={`/perfil/${resena.usuario?.username}`} className={styles.entradaUsuario} style={{ display: 'inline-flex', alignItems: 'center' }}>
              @{resena.usuario?.username}
              {resena.usuario?.logroDestacado && (
                <span 
                  style={{ display: 'inline-flex', alignItems: 'center', marginLeft: '6px', verticalAlign: 'middle', width: 14, height: 14 }}
                  title={resena.usuario.logroDestacado.nombre}
                  dangerouslySetInnerHTML={{ __html: sanitizeLogroSvg(getPixelSvgForLogro(resena.usuario.logroDestacado)) }}
                />
              )}
            </Link>
            {!hideAnimeContext && (
              <>
                {' '}<span className={styles.entradaAccion}>dejó una reseña de</span>{' '}
                {resena.anime && (
                  <Link to={`/anime/${resena.anime.externalId}`} className={styles.entradaAnime}>
                    {resena.anime.titulo}
                  </Link>
                )}
              </>
            )}
          </p>
          {resena.esPublica === false && (
            <span className={styles.badgePrivada} title="Reseña privada">
              <Lock size={13} /> <span className={styles.textoPrivada}>Solo tú</span>
            </span>
          )}
        </div>

        {/* Mid: Textos y Media (lado a lado) */}
        <div className={styles.entradaMid}>
          <div className={styles.entradaTextos}>
            {/* Contenido / spoiler */}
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

            {/* Etiquetas */}
            {resena.etiquetas && resena.etiquetas.length > 0 && (
              <div className={styles.etiquetasWrap}>
                {resena.etiquetas.map((t: string) => <span key={t} className={styles.etiqueta}>{t}</span>)}
              </div>
            )}

            {/* Fecha */}
            <p className={styles.entradaFecha}>
              <span>Publicado el {new Date(resena.creadoEn).toLocaleDateString('es-DO', {
                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
              })}</span>
              {resena.editadoEn && <span className={styles.editado}>(editado)</span>}
              {resena.fechaVisto && (
                <span className={styles.badgeVisto}>
                  Visto en: {new Date(resena.fechaVisto).toLocaleDateString('es-DO')}
                </span>
              )}
            </p>
          </div>

          {/* Imagen del anime + estrellas */}
          {((resena.anime?.imagenUrl && !hideAnimeContext) || resena.calificacion) && (
            <div className={styles.entradaMedia}>
              {resena.anime?.imagenUrl && !hideAnimeContext && (
                <Link to={`/anime/${resena.anime.externalId}`} className={styles.entradaThumb}>
                  <img src={resena.anime.imagenUrl} alt={resena.anime.titulo} />
                </Link>
              )}
              {resena.calificacion && (
                <div className={styles.entradaRatingBox}>
                  <span className={styles.entradaEstrellas} style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                    {Array.from({ length: 5 }).map((_, i) => {
                      const val = ((resena.calificacion || 0) / 10) * 5
                      if (val >= i + 1) return <Star key={i} size={14} fill="currentColor" strokeWidth={0} />
                      if (val >= i + 0.5) return <StarHalf key={i} size={14} fill="currentColor" strokeWidth={0} />
                      return <Star key={i} size={14} fill="#4b5563" strokeWidth={0} />
                    })}
                  </span>
                  <span className={styles.entradaCalificacion}>{resena.calificacion}/10</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interacciones (likes/comentarios) - Ocupa todo el ancho abajo */}
        <div className={styles.interaccionesWrap}>
          <FeedItemInteractions
            itemId={resena.id}
            tipo="resena"
            isOwner={isOwner}
            initialLikes={resena.totalLikes || 0}
            initialHasLiked={resena.hasLiked || false}
            initialCommentsCount={resena.totalComentarios || 0}
            initialComments={resena.comentarios}
            hideCommentPreview={true}
            onDeleted={(id) => onDeleted?.(id)}
          />
        </div>
      </div>

      {/* Menú 3 puntos (disponible para todos) */}
      <div className={styles.menuWrapAbsolute}>
        <button className={styles.btnMore} onClick={() => setMenuAbierto(!menuAbierto)} title="Opciones">
          <MoreHorizontal size={14} />
        </button>
        {menuAbierto && (
          <div className={styles.dropdown}>
            {isOwner ? (
              <>
                <button className={styles.dropdownItem} onClick={() => { setModalEditAbierto(true); setMenuAbierto(false); }}>
                  <Pencil size={14} /> Editar
                </button>
                <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { handleEliminar(); setMenuAbierto(false); }}>
                  <Trash2 size={14} /> Eliminar
                </button>
              </>
            ) : (
              <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { setModalReporteAbierto(true); setMenuAbierto(false); }}>
                <AlertTriangle size={14} /> Reportar
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modal de edición */}
      {modalEditAbierto && (
        <ReviewModal
          resenaToEdit={resena}
          onClose={() => setModalEditAbierto(false)}
          onSaved={(res) => {
            setModalEditAbierto(false)
            const resData = res as { calificacion?: number, contenido?: string, etiquetas?: string[], contieneSpoiler?: boolean, esPublica?: boolean, fechaVisto?: string, editadoEn?: string };
            const actualizado = {
              ...resena,
              calificacion: resData.calificacion ?? resena.calificacion,
              contenido: resData.contenido ?? resena.contenido,
              etiquetas: resData.etiquetas ?? resena.etiquetas,
              contieneSpoiler: resData.contieneSpoiler ?? resena.contieneSpoiler,
              esPublica: resData.esPublica ?? resena.esPublica,
              fechaVisto: resData.fechaVisto ?? resena.fechaVisto,
              editadoEn: resData.editadoEn ?? new Date().toISOString(),
            }
            setResena(actualizado)
            onUpdated?.(actualizado)
          }}
        />
      )}

      {/* Modal de Reporte */}
      <ReportarModal
        isOpen={modalReporteAbierto}
        onClose={() => setModalReporteAbierto(false)}
        tipoContenido="RESENA"
        contenidoId={resena.id}
        reportadoId={resena.usuarioId}
      />
    </article>
  )
}
