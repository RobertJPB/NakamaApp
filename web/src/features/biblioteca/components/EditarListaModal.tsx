import React, { useState } from 'react'
import { X, Image as ImageIcon, Lock, Unlock } from 'lucide-react'
import styles from './CrearListaModal.module.css'
import { uploadToStorage, buildStoragePath } from '../../../lib/uploadToStorage'

interface EditarListaModalProps {
  lista: {
    id: string
    nombre: string
    descripcion?: string
    imagenUrl?: string
    esPrivada?: boolean
  }
  onClose: () => void
  onEditar: (columnaId: string, datos: { nombre?: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }) => void
  onEliminar?: (columnaId: string) => void
  userId?: string
}

export const EditarListaModal: React.FC<EditarListaModalProps> = ({ lista, onClose, onEditar, onEliminar, userId }) => {
  const [nombre, setNombre] = useState(lista.nombre || '')
  const [descripcion, setDescripcion] = useState(lista.descripcion || '')
  const [imagenFile, setImagenFile] = useState<File | null>(null)
  const [imagenPreview, setImagenPreview] = useState<string | null>(lista.imagenUrl || null)
  const [esPrivada, setEsPrivada] = useState(lista.esPrivada || false)
  const [subiendo, setSubiendo] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) { setImagenFile(null); return }
    setImagenFile(file)
    setImagenPreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nombre.trim()) return
    setSubiendo(true)
    try {
      let imagenUrl: string | undefined = lista.imagenUrl
      if (imagenFile && userId) {
        const path = buildStoragePath(userId, 'lista', imagenFile)
        imagenUrl = await uploadToStorage('publicaciones', path, imagenFile)
      }
      onEditar(lista.id, {
        nombre: nombre.trim(),
        descripcion: descripcion.trim() || undefined,
        imagenUrl,
        esPrivada,
      })
    } finally {
      setSubiendo(false)
    }
  }

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContent}>
        <div className={styles.modalHeader}>
          <h2>Editar Lista</h2>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.modalBody}>
          <div className={styles.inputGroup}>
            <label>Título <span className={styles.requiredDot}>*</span></label>
            <input 
              type="text" 
              value={nombre} 
              onChange={(e) => setNombre(e.target.value)} 
              placeholder="Ej. Mis Shonens Favoritos..." 
              autoFocus
              required
              className={styles.input}
            />
          </div>

          <div className={styles.inputGroup}>
            <label>Mensaje / Descripción</label>
            <textarea 
              value={descripcion} 
              onChange={(e) => setDescripcion(e.target.value)} 
              placeholder="Escribe algo sobre esta lista..." 
              className={styles.textarea}
              rows={3}
            />
          </div>

          <div className={styles.inputGroup}>
            <label>Portada (Sube una imagen)</label>
            <div className={styles.imageInputWrapper}>
              <ImageIcon size={18} className={styles.inputIcon} />
              <input 
                type="file" 
                accept="image/*"
                onChange={handleFileChange} 
                className={`${styles.input} ${styles.inputWithIcon}`}
              />
            </div>
          </div>

          <div className={styles.inputGroup} style={{ marginTop: '16px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={esPrivada}
                onChange={(e) => setEsPrivada(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-acento)' }}
              />
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-texto)', fontWeight: 500 }}>
                {esPrivada ? <Lock size={16} color="#ff4757" /> : <Unlock size={16} color="var(--color-texto-muted)" />}
                Lista Privada
              </span>
            </label>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-texto-muted)', marginTop: '4px', marginLeft: '26px' }}>
              Si la lista es privada, no aparecerá en tu perfil público.
            </p>
          </div>

          <div className={styles.modalFooter} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              {onEliminar && (
                <button 
                  type="button" 
                  className={styles.btnCancel} 
                  style={{ color: '#ff4757', borderColor: 'rgba(255, 71, 87, 0.3)' }}
                  onClick={() => {
                    if (window.confirm('¿Estás seguro de que quieres eliminar esta lista? Esta acción no se puede deshacer.')) {
                      onEliminar(lista.id)
                    }
                  }}
                >
                  Eliminar Lista
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="button" className={styles.btnCancel} onClick={onClose}>Cancelar</button>
              <button type="submit" className={styles.btnSubmit} disabled={!nombre.trim() || subiendo}>
                {subiendo ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
