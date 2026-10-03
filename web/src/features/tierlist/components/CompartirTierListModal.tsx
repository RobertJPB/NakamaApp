import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { X, Send } from 'lucide-react'
import { api } from '../../../lib/axios'
import { useComunidades } from '../../../hooks/useComunidad'
import { useAuth } from '../../../hooks/useAuth'
import { uploadToStorage } from '../../../lib/uploadToStorage'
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
  const { usuario } = useAuth()

  const compartirMutation = useMutation({
    mutationFn: async () => {
      if (!usuario) throw new Error('No autenticado')

      // 1. Convertir base64 a File
      const res = await fetch(imageSrc)
      const blob = await res.blob()
      const file = new File([blob], `tierlist-${Date.now()}.png`, { type: 'image/png' })

      // 2. Subir a storage
      const uploadedUrl = await uploadToStorage('publicaciones', `${usuario.id}/tierlists-${Date.now()}.png`, file)

      // 3. Crear publicación
      if (destino === 'feed') {
        await api.post('/api/feed', {
          contenido,
          imagenUrl: uploadedUrl,
          tipo: 'texto'
        })
      } else {
        await api.post(`/api/comunidades/${destino}/publicaciones`, {
          contenido,
          imagenUrl: uploadedUrl,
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

  if (!isOpen) return null

  const handleCompartir = () => {
    compartirMutation.mutate()
  }

  return (
    <div role="presentation" className={styles.modalOverlay} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="modal-title" className={styles.modalContent} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 id="modal-title">Publicar Tier List</h3>
          <button className={styles.btnClose} onClick={onClose} aria-label="Cerrar modal"><X size={20} /></button>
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
            <label htmlFor="destinoSelect">Dónde Publicar</label>
            <select
              id="destinoSelect"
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
