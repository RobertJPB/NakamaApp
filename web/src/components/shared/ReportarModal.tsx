import React, { useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { api } from '../../lib/axios'
import styles from './ReportarModal.module.css'

interface Props {
  isOpen: boolean
  onClose: () => void
  tipoContenido: 'USUARIO' | 'RESENA' | 'PUBLICACION'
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

import { useMutation } from '@tanstack/react-query'

export const ReportarModal: React.FC<Props> = ({ isOpen, onClose, tipoContenido, contenidoId, reportadoId }) => {
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const [descripcion, setDescripcion] = useState('')
  const [exito, setExito] = useState(false)

  const reportarMutation = useMutation({
    mutationFn: async (payload: unknown) => {
      await api.post('/api/reportes', payload)
    },
    onSuccess: () => {
      setExito(true)
      setTimeout(() => {
        setExito(false)
        onClose()
      }, 2000)
    },
    onError: () => {
      alert('Error al enviar el reporte. Por favor intenta de nuevo.')
    }
  })

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    reportarMutation.mutate({
      tipoContenido,
      contenidoId,
      reportadoId,
      motivo,
      descripcion
    })
  }

  return (
    <div role="button" tabIndex={0} className={styles.overlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={onClose}>
      <div role="button" tabIndex={0} className={styles.modal} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>
            <AlertTriangle size={20} className={styles.icon} />
            Reportar {tipoContenido.toLowerCase()}
          </h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
        </div>

        {exito ? (
          <div className={styles.success}>
            <p>¡Reporte enviado con éxito!</p>
            <span>Nuestro equipo de moderación lo revisará pronto.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            <p className={styles.subtitle}>Ayúdanos a mantener la comunidad segura. ¿Qué ocurre con este contenido?</p>
            
            <div className={styles.field}>
              <label>Motivo principal</label>
              <select value={motivo} onChange={e => setMotivo(e.target.value)} required>
                {MOTIVOS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>

            <div className={styles.field}>
              <label>Detalles adicionales (Opcional)</label>
              <textarea 
                value={descripcion} 
                onChange={e => setDescripcion(e.target.value)}
                placeholder="Explica brevemente por qué estás reportando esto..."
                rows={3}
              />
            </div>

            <div className={styles.actions}>
              <button type="button" className={styles.btnCancel} onClick={onClose}>Cancelar</button>
              <button type="submit" className={styles.btnSubmit} disabled={reportarMutation.isPending}>
                {reportarMutation.isPending ? 'Enviando...' : 'Enviar reporte'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
