import React, { useState, useRef, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import { Link } from 'react-router-dom'
import { useAuth } from '../../../hooks/useAuth'
import { MoreHorizontal, Flag, Pencil, AlertTriangle, Trash2 } from 'lucide-react'
import { FeedItemInteractions } from '../../feed/components/FeedItemInteractions'
import { getPixelSvgForLogro } from '../../../lib/achievements'
import DOMPurify from 'dompurify'
import styles from './PublicacionCard.module.css'

interface Props { 
  publicacion: { id: string, tipo?: string, contenido?: string, titulo?: string, opciones?: { id: string, texto?: string, votos?: number, imagenUrl?: string, votosUsuarios?: { usuarioId: string }[] }[], resena?: { contieneSpoiler?: boolean, anime?: { titulo?: string, imagenUrl?: string }, calificacion?: number }, resenaPersonaje?: { contieneSpoiler?: boolean, contenido?: string, personajeImagen?: string, personajeNombre?: string, calificacion?: number }, imagenUrl?: string, totalLikes?: number, totalComentarios?: number, comentarios?: unknown[], hasLiked?: boolean, usuario?: { id: string, username?: string, avatarUrl?: string, nombreDisplay?: string, logroDestacado?: unknown }, creadoEn: string, comunidad?: { nombre?: string }, comunidadId?: string }; 
  onVotar?: (opcionId: string) => void;
  miRol?: 'admin' | 'moderador' | 'miembro' | null;
  onEliminar?: (pubId: string) => void;
}

export const PublicacionCard: React.FC<Props> = ({ publicacion, onVotar, miRol, onEliminar }) => {
  const { estaAutenticado, usuario } = useAuth()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [editando,    setEditando]    = useState(false)
  const [editTexto,   setEditTexto]   = useState(publicacion.contenido ?? '')
  const [spoilerAceptado, setSpoilerAceptado] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuAbierto(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const editarMutation = useMutation({
    mutationFn: async (payload: { contenido: string }) => {
      await api.put(`/comunidades/publicaciones/${publicacion.id}`, payload)
    },
    onSuccess: (_, payload) => {
      publicacion.contenido = payload.contenido
      setEditando(false)
    },
    onError: (err) => {
      console.error(err)
      alert('Error al guardar edición')
    }
  })

  const guardarEdicion = () => {
    if (!editTexto.trim() || editTexto === publicacion.contenido) {
      setEditando(false)
      return
    }
    editarMutation.mutate({ contenido: editTexto })
  }

  const reportarMutation = useMutation({
    mutationFn: async (payload: { tipo: 'publicacion' | 'comentario', referenciaId: string }) => {
      await api.post('/api/reportes', payload)
    },
    onSuccess: () => {
      alert('Reporte enviado a los moderadores. Gracias por mantener la comunidad segura.')
    },
    onError: () => {
      alert('Ocurrió un error al enviar el reporte.')
    }
  })

  const reportar = (tipo: 'publicacion' | 'comentario', id: string) => {
    if (!window.confirm(`¿Estás seguro de reportar este ${tipo} como inapropiado?`)) return
    reportarMutation.mutate({ tipo, referenciaId: id })
  }

  const eliminarMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/api/feed/${publicacion.tipo === 'resena' ? 'resena' : 'publicacion'}/${publicacion.id}`)
    },
    onSuccess: () => {
      window.location.reload()
    }
  })

  const tiempoRelativo = (fecha: string) => {
    const diff = Date.now() - new Date(fecha).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 60)   return `hace ${mins}m`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24)    return `hace ${hrs}h`
    const dias = Math.floor(hrs / 24)
    if (dias < 30)   return `hace ${dias}d`
    return new Date(fecha).toLocaleDateString('es-DO', { month: 'short', day: 'numeric' })
  }

  const renderOpcionesEncuesta = () => {
    if (!publicacion.opciones) return null
    
    // Check if current user voted
    const votedOption = publicacion.opciones.find((o: { id: string, votosUsuarios?: { usuarioId: string }[] }) => o.votosUsuarios?.some((v: { usuarioId: string }) => v.usuarioId === usuario?.id))
    const totalVotos = publicacion.opciones.reduce((acc: number, o: { votos?: number }) => acc + (o.votos ?? 0), 0)

    return (
      <div className={styles.encuestaContainer}>
        {publicacion.opciones.map((o: { id: string, texto?: string, votos?: number, imagenUrl?: string }) => {
          const isVoted = votedOption?.id === o.id
          const percentage = totalVotos > 0 ? Math.round(((o.votos ?? 0) / totalVotos) * 100) : 0
          
          return (
            <button 
              key={o.id} 
              className={`${styles.encuestaOpcion} ${isVoted ? styles.voted : ''} ${votedOption ? styles.disabledOpcion : ''}`}
              onClick={() => {
                if (!votedOption && onVotar) onVotar(o.id)
              }}
              disabled={!!votedOption || !estaAutenticado}
            >
              {votedOption && <div className={styles.encuestaBar} style={{ width: `${percentage}%` }} />}
              <div className={styles.encuestaContent}>
                {o.imagenUrl && <img src={o.imagenUrl} alt="" className={styles.opcionImagen} />}
                <span className={styles.encuestaText}>{o.texto}</span>
              </div>
              {votedOption && <span className={styles.encuestaPercent}>{percentage}%</span>}
            </button>

          )
        })}
        <div className={styles.encuestaTotal}>{totalVotos} votos</div>
      </div>
    )
  }

  return (
    <article className={styles.card}>
      {/* Cabecera */}
      <div className={styles.header}>
        <Link to={`/perfil/${publicacion.usuario?.username}`} className={styles.usuario}>
          <div className={styles.avatar}>
            {publicacion.usuario?.avatarUrl
              ? <img src={publicacion.usuario.avatarUrl} alt="" />
              : <span>{publicacion.usuario?.username?.[0]?.toUpperCase()}</span>
            }
          </div>
          <div>
            <p className={styles.nombre} style={{ display: 'flex', alignItems: 'center' }}>
              {publicacion.usuario?.nombreDisplay}
              {!!(publicacion.usuario?.logroDestacado as { nombre?: string }) && (
                <span 
                  style={{ display: 'inline-flex', alignItems: 'center', marginLeft: '6px', verticalAlign: 'middle', width: 14, height: 14 }}
                  title={(publicacion.usuario?.logroDestacado as { nombre: string })?.nombre}
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(getPixelSvgForLogro(publicacion.usuario?.logroDestacado as any)) }}
                />
              )}
            </p>
            <p className={styles.meta}>
              @{publicacion.usuario?.username} · {tiempoRelativo(publicacion.creadoEn)}
              {publicacion.comunidad && (
                <>
                  {' '}en{' '}
                  <Link 
                    to={`/comunidades/${publicacion.comunidadId}`} 
                    className={styles.metaComunidad}
                    onClick={e => e.stopPropagation()}
                  >
                    {publicacion.comunidad.nombre}
                  </Link>
                </>
              )}
            </p>
          </div>
        </Link>

        {estaAutenticado && (
          <div ref={menuRef} className={styles.menuWrap}>
            <button
              className={styles.btnAccion}
              onClick={() => setMenuAbierto(p => !p)}
              title="Más opciones"
            >
              <MoreHorizontal size={18} />
            </button>
            {menuAbierto && (
              <div className={styles.dropdown}>
                {publicacion.usuario?.id === usuario?.id && (
                  <button className={styles.dropdownItem} onClick={() => { setEditando(true); setMenuAbierto(false) }}>
                    <Pencil size={14} /> Editar
                  </button>
                )}
                {(publicacion.usuario?.id === usuario?.id || miRol === 'admin' || miRol === 'moderador') && (
                  <>
                    <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { setMenuAbierto(false); setConfirmDelete(true) }}>
                      <Trash2 size={14} /> Eliminar
                    </button>
                    <div className={styles.dropdownSeparator} />
                  </>
                )}
                {publicacion.usuario?.id !== usuario?.id && (
                  <button className={`${styles.dropdownItem} ${styles.dropdownDanger}`} onClick={() => { setMenuAbierto(false); reportar('publicacion', publicacion.id) }}>
                    <Flag size={14} /> Denunciar
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Contenido */}
      {publicacion.titulo && <h3 className={styles.titulo}>{publicacion.titulo}</h3>}
      {editando ? (
        <div className={styles.editarWrap}>
          <textarea 
            className={styles.editarInput} 
            value={editTexto} 
            onChange={(e) => setEditTexto(e.target.value)}
            rows={3}
            autoFocus
          />
          <div className={styles.editarActions}>
            <button className={styles.btnCancelar} onClick={() => { setEditando(false); setEditTexto(publicacion.contenido ?? '') }}>Cancelar</button>
            <button className={styles.btnGuardar} onClick={guardarEdicion} disabled={editarMutation.isPending}>{editarMutation.isPending ? 'Guardando...' : 'Guardar'}</button>
          </div>
        </div>
      ) : (
        ((publicacion.tipo === 'resena' && publicacion.resena?.contieneSpoiler) || 
         (publicacion.tipo === 'resena_personaje' && publicacion.resenaPersonaje?.contieneSpoiler)) && !spoilerAceptado ? (
          <div className={styles.spoilerWarning}>
            <AlertTriangle size={24} />
            <p style={{ margin: 0 }}>¡Alerta de Spoiler!</p>
            <button className={styles.btnVerSpoiler} onClick={() => setSpoilerAceptado(true)}>Mostrar reseña</button>
          </div>
        ) : (
          (publicacion.contenido || publicacion.resenaPersonaje?.contenido) && (
            <p className={styles.contenido}>{publicacion.contenido || publicacion.resenaPersonaje?.contenido}</p>
          )
        )
      )}
      
      {publicacion.imagenUrl && (
        <div style={{ marginTop: '12px', borderRadius: '8px', overflow: 'hidden' }}>
          <img src={publicacion.imagenUrl} alt="" className={styles.imagen} style={{ width: '100%', maxHeight: '400px', objectFit: 'cover' }} />
        </div>
      )}

      {publicacion.tipo === 'encuesta' && renderOpcionesEncuesta()}
      
      {publicacion.tipo === 'resena' && publicacion.resena && (
        <div className={styles.resenaBox}>
          {publicacion.resena.anime && (
            <div className={styles.resenaAnimeInfo}>
              <img src={publicacion.resena.anime.imagenUrl} alt="" className={styles.resenaImg} />
              <h4>{publicacion.resena.anime.titulo}</h4>
            </div>
          )}
          <div className={styles.resenaEstrellas}>★ {publicacion.resena.calificacion} / 10</div>
        </div>
      )}

      {publicacion.tipo === 'resena_personaje' && publicacion.resenaPersonaje && (
        <div className={styles.resenaBox}>
          <div className={styles.resenaAnimeInfo}>
            {publicacion.resenaPersonaje.personajeImagen && (
              <img src={publicacion.resenaPersonaje.personajeImagen} alt="" className={styles.resenaImg} />
            )}
            <h4>{publicacion.resenaPersonaje.personajeNombre}</h4>
          </div>
          <div className={styles.resenaEstrellas}>★ {publicacion.resenaPersonaje.calificacion} / 10</div>
        </div>
      )}

      <FeedItemInteractions 
        tipo={publicacion.tipo === 'resena' ? 'resena' : 'publicacion'}
        itemId={publicacion.id}
        initialLikes={publicacion.totalLikes ?? 0}
        initialCommentsCount={publicacion.totalComentarios ?? 0}
        initialComments={publicacion.comentarios as any}
        initialHasLiked={publicacion.hasLiked ?? false}
        isOwner={publicacion.usuario?.id === usuario?.id || miRol === 'admin' || miRol === 'moderador'}
        onDeleted={onEliminar || (() => {})}
      />

      {confirmDelete && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <h3 className={styles.modalTitle}>¿Seguro que quieres eliminar esto?</h3>
            <p className={styles.modalText}>Esta acción no se puede deshacer.</p>
            <div className={styles.modalActions}>
              <button className={styles.modalBtnCancel} onClick={() => setConfirmDelete(false)}>Cancelar</button>
              <button className={styles.modalBtnDelete} onClick={() => { 
                setConfirmDelete(false); 
                if (onEliminar) onEliminar(publicacion.id); 
                else eliminarMutation.mutate()
              }} disabled={eliminarMutation.isPending}>{eliminarMutation.isPending ? 'Eliminando...' : 'Eliminar'}</button>
            </div>
          </div>
        </div>
      )}
    </article>
  )
}
