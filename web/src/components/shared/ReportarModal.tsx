import React, { useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { sharedApi } from './api'
import styles from './ReportarModal.module.css'

export type TipoContenidoReporte = 'USUARIO' | 'RESENA' | 'PUBLICACION' | 'COMENTARIO'

interface Props {
  isOpen: boolean
  onClose: () => void
  tipoContenido: TipoContenidoReporte
  contenidoId?: string
  reportadoId?: string
}

const MOTIVOS = [
  'Spam o autopromoción',
  'Acoso o discurso de odio',
  'Contenido inapropiado / NSFW',
  'Spoiler no marcado',
  'Información falsa',
  'Otro'
]

const NOMBRE_TIPO: Record<TipoContenidoReporte, string> = {
  USUARIO: 'usuario',
  RESENA: 'reseña',
  PUBLICACION: 'publicación',
  COMENTARIO: 'comentario',
}

/** Pantalla única para denunciar usuarios, reseñas, publicaciones y comentarios. */
export const ReportarModal: React.FC<Props> = ({ isOpen, onClose, tipoContenido, contenidoId, reportadoId }) => {
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const [descripcion, setDescripcion] = useState('')
  const [exito, setExito] = useState(false)
  const [error, setError] = useState('')

  const cerrar = () => {
    setMotivo(MOTIVOS[0])
    setDescripcion('')
    setExito(false)
    setError('')
    onClose()
  }

  const reportarMutation = useMutation({
    mutationFn: async (payload: unknown) => {
      await sharedApi.reportar(payload)
    },
    onSuccess: () => {
      setExito(true)
      setTimeout(cerrar, 2000)
    },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg && msg !== 'Datos inválidos' ? msg : 'No se pudo enviar el reporte. Inténtalo de nuevo.')
    }
  })

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    reportarMutation.mutate({
      tipoContenido,
      contenidoId,
      reportadoId,
      motivo,
      descripcion: descripcion.trim() || undefined,
    })
  }

  const nombre = NOMBRE_TIPO[tipoContenido]

  return (
    <div role="button" tabIndex={0} className={styles.overlay} onKeyDown={(e) => { if (e.key === 'Escape') cerrar() }} onClick={cerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reportar-titulo"
        className={styles.modal}
        onClick={e => e.stopPropagation()}
        onKeyDown={e => { if (e.key !== 'Escape') e.stopPropagation() }}
      >
        <div className={styles.header}>
          <h2 className={styles.title} id="reportar-titulo">
            <AlertTriangle size={20} className={styles.icon} />
            Denunciar {nombre}
          </h2>
          <button className={styles.closeBtn} onClick={cerrar} aria-label="Cerrar"><X size={20} /></button>
        </div>

        {exito ? (
          <div className={styles.success}>
            <p>¡Denuncia enviada!</p>
            <span>Nuestro equipo de moderación la revisará pronto.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            <p className={styles.subtitle}>Ayúdanos a mantener la comunidad segura. ¿Qué ocurre con {tipoContenido === 'USUARIO' ? 'este usuario' : `esta ${nombre}`}?</p>

            <div className={styles.field}>
              <label htmlFor="reportar-motivo">Motivo principal</label>
              <select id="reportar-motivo" value={motivo} onChange={e => setMotivo(e.target.value)} required>
                {MOTIVOS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="reportar-detalles">Detalles adicionales (opcional)</label>
              <textarea
                id="reportar-detalles"
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                placeholder="Explica brevemente por qué lo denuncias..."
                rows={3}
                maxLength={1000}
              />
            </div>

            {error && <p role="alert" style={{ color: 'var(--color-error)', fontSize: 'var(--text-sm)', margin: 0 }}>{error}</p>}

            <div className={styles.actions}>
              <button type="button" className={styles.btnCancel} onClick={cerrar}>Cancelar</button>
              <button type="submit" className={styles.btnSubmit} disabled={reportarMutation.isPending}>
                {reportarMutation.isPending ? 'Enviando...' : 'Enviar denuncia'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
