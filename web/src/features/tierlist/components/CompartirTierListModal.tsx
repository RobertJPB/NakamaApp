import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { X, Send } from 'lucide-react'
import { api } from '../../../lib/axios'
import { useComunidades } from '../../../hooks/useComunidad'
import styles from './CompartirTierListModal.module.css'

interface Props {
  isOpen: boolean
  onClose: () => void
  imageSrc: string
}

export const CompartirTierListModal: React.FC<Props> = ({ isOpen, onClose, imageSrc }) => {
  const [contenido, setContenido] = useState('')
  const [destino, setDestino] = useState('feed') // 'feed' o community ID
  const { comunidades } = useComunidades()

  if (!isOpen) return null

  const compartirMutation = useMutation({
    mutationFn: async () => {
      if (destino === 'feed') {
        await api.post('/api/feed', {
          contenido,
          imagenUrl: imageSrc,
          tipo: 'texto'
        })
      } else {
        await api.post(`/api/comunidades/${destino}/publicaciones`, {
          contenido,
          imagenUrl: imageSrc,
          tipo: 'texto'
        })
      }
    },
    onSuccess: () => {
      alert('¡Tier list publicada exitosamente!')
      onClose()
      setContenido('')
      setDestino('feed')
    },
    onError: (err) => {
      console.error(err)
      alert('Hubo un error al publicar la tier list.')
    }
  })

  const handleCompartir = () => {
    compartirMutation.mutate()
  }

  return (
    <div role="button" tabIndex={0} className={styles.modalOverlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={onClose}>
      <div role="button" tabIndex={0} className={styles.modalContent} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>Publicar Tier List</h3>
          <button className={styles.btnClose} onClick={onClose}><X size={20} /></button>
        </div>
        
        <div className={styles.modalBody}>
          <img src={imageSrc} alt="Preview" className={styles.previewImage} />
          
          <div className={styles.formGroup}>
            <label>Mensaje (Opcional)</label>
            <textarea
              className={styles.textarea}
              placeholder="¿Qué opinas de tu clasificación?"
              value={contenido}
              onChange={e => setContenido(e.target.value)}
              disabled={compartirMutation.isPending}
            />
          </div>

          <div className={styles.formGroup}>
            <label>Dónde Publicar</label>
            <select
              className={styles.select}
              value={destino}
              onChange={e => setDestino(e.target.value)}
              disabled={compartirMutation.isPending}
            >
              <option value="feed">Mi Feed Personal</option>
              {comunidades && comunidades.map((c: { id: string, nombre: string }) => (
                <option key={c.id} value={c.id}>Comunidad: {c.nombre}</option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button className={styles.btnCancel} onClick={onClose} disabled={compartirMutation.isPending}>Cancelar</button>
          <button className={styles.btnSubmit} onClick={handleCompartir} disabled={compartirMutation.isPending}>
            <Send size={18} />
            {compartirMutation.isPending ? 'Publicando...' : 'Publicar'}
          </button>
        </div>
      </div>
    </div>
  )
}
