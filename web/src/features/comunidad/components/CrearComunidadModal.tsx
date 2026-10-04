import React, { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Image as ImageIcon, X } from 'lucide-react'
import { api } from '../../../lib/axios'
import styles from './CrearComunidadModal.module.css'
import { uploadToStorage, buildStoragePath } from '../../../lib/uploadToStorage'
import { useAuth } from '../../../hooks/useAuth'

interface Props {
  onClose: () => void
  onCreated: () => void
  comunidadToEdit?: { id?: string, nombre?: string, descripcion?: string, tipo?: string, imagenUrl?: string, bannerUrl?: string, esPrivada?: boolean }
}

export const CrearComunidadModal: React.FC<Props> = ({ onClose, onCreated, comunidadToEdit }) => {
  const { usuario } = useAuth()
  const [nombre, setNombre] = useState(comunidadToEdit?.nombre || '')
  const [descripcion, setDescripcion] = useState(comunidadToEdit?.descripcion || '')
  const [tipo] = useState(comunidadToEdit?.tipo || 'anime')
  const [esPrivada, setEsPrivada] = useState(comunidadToEdit?.esPrivada || false)
  const [imagenFile, setImagenFile] = useState<File | null>(null)
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [imagenPreview, setImagenPreview] = useState<string | null>(comunidadToEdit?.imagenUrl || null)
  const [bannerPreview, setBannerPreview] = useState<string | null>(comunidadToEdit?.bannerUrl || null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      setImagenFile(null)
      setImagenPreview(null)
      return
    }
    setImagenFile(file)
    setImagenPreview(URL.createObjectURL(file))
  }

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      setBannerFile(null)
      setBannerPreview(null)
      return
    }
    setBannerFile(file)
    setBannerPreview(URL.createObjectURL(file))
  }

  const queryClient = useQueryClient()

  const guardarMutation = useMutation({
    mutationFn: async (payload: unknown) => {
      if (comunidadToEdit) {
        return await api.put(`/api/comunidades/${comunidadToEdit.id}`, payload)
      } else {
        return await api.post('/api/comunidades', payload)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comunidades'] })
      onCreated()
      onClose()
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { error?: string, message?: string } }, message?: string }
      const msg = err.response?.data?.error || err.response?.data?.message || err.message || 'Error al guardar la comunidad'
      setError(msg)
    }
  })

  const eliminarMutation = useMutation({
    mutationFn: async () => {
      if (!comunidadToEdit) return
      return await api.delete(`/api/comunidades/${comunidadToEdit.id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comunidades'] })
      onCreated()
      onClose()
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { error?: string } } }
      setError(err.response?.data?.error || 'Error al eliminar la comunidad')
    }
  })

  const handleCrear = async () => {
    if (!nombre.trim()) {
      setError('El nombre es obligatorio')
      return
    }
    setEnviando(true)
    setError('')
    try {
      let finalImagenUrl = comunidadToEdit?.imagenUrl || ''
      let finalBannerUrl = comunidadToEdit?.bannerUrl || ''

      if (imagenFile && usuario?.id) {
        try {
          const path = buildStoragePath(usuario.id, 'comunidad-avatar', imagenFile)
          finalImagenUrl = await uploadToStorage('publicaciones', path, imagenFile)
        } catch {
          // fail silently
        }
      } else if (!imagenPreview) {
        finalImagenUrl = ''
      }

      if (bannerFile && usuario?.id) {
        try {
          const path = buildStoragePath(usuario.id, 'comunidad-banner', bannerFile)
          finalBannerUrl = await uploadToStorage('publicaciones', path, bannerFile)
        } catch {
          // fail silently
        }
      } else if (!bannerPreview) {
        finalBannerUrl = ''
      }

      const payload = {
        nombre,
        descripcion,
        tipo,
        esPrivada,
        imagenUrl: finalImagenUrl,
        bannerUrl: finalBannerUrl
      }

      await guardarMutation.mutateAsync(payload)
    } finally {
      setEnviando(false)
    }
  }

  const handleEliminar = () => {
    if (!comunidadToEdit) return
    if (!window.confirm('¿Seguro que quieres eliminar esta comunidad? Esta acción no se puede deshacer.')) return
    
    setEnviando(true)
    setError('')
    eliminarMutation.mutate(undefined, { onSettled: () => setEnviando(false) })
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2>{comunidadToEdit ? 'Editar Comunidad' : 'Crear Comunidad'}</h2>
          <button className={styles.closeBtn} onClick={onClose}>×</button>
        </div>

        <div className={styles.body}>
          {error && <div className={styles.error}>{error}</div>}

          <div className={styles.field}>
            <label>Nombre de la comunidad {comunidadToEdit && '(No se puede cambiar)'}</label>
            <input 
              type="text" 
              value={nombre} 
              onChange={e => setNombre(e.target.value)} 
              placeholder="Ej. Fans de One Piece" 
              className={styles.input}
              maxLength={100}
              disabled={!!comunidadToEdit}
              style={{ opacity: comunidadToEdit ? 0.7 : 1, cursor: comunidadToEdit ? 'not-allowed' : 'text' }}
            />
          </div>

          <div className={styles.field}>
            <label>Descripción</label>
            <textarea 
              value={descripcion} 
              onChange={e => setDescripcion(e.target.value)} 
              placeholder="¿De qué trata esta comunidad?" 
              className={styles.textarea}
              maxLength={500}
              rows={3}
            />
          </div>

          <div className={styles.field} style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '12px' }}>
            <label htmlFor="esPrivada" style={{ cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
              <input 
                type="checkbox" 
                id="esPrivada" 
                checked={esPrivada} 
                onChange={e => setEsPrivada(e.target.checked)} 
                style={{ width: 18, height: 18, cursor: 'pointer', accentColor: 'var(--color-acento)' }}
              />
              🔒 Hacer esta comunidad privada
            </label>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-texto-suave)', margin: 0, paddingLeft: '26px' }}>
              Si activas esta opción, solo los miembros con enlace de invitación o cuyas solicitudes apruebes podrán unirse y ver las publicaciones.
            </p>
          </div>

          <div className={styles.field}>
            <label>Avatar / Ícono de la comunidad</label>
            <div className={styles.imageInputWrapper}>
              {!imagenPreview ? (
                <label className={styles.uploadArea}>
                  <ImageIcon size={24} />
                  <span>Subir avatar (círculo)</span>
                  <input type="file" accept="image/*" onChange={handleAvatarChange} hidden />
                </label>
              ) : (
                <div className={styles.previewArea}>
                  <img src={imagenPreview} alt="Avatar de la comunidad" className={styles.imagePreview} />
                  <button className={styles.btnRemoveImage} onClick={() => { setImagenFile(null); setImagenPreview(null) }}><X size={16}/></button>
                </div>
              )}
            </div>
          </div>

          <div className={styles.field}>
            <label>Fondo de Portada (Banner)</label>
            <div className={styles.imageInputWrapper}>
              {!bannerPreview ? (
                <label className={styles.uploadArea}>
                  <ImageIcon size={24} />
                  <span>Subir portada (rectangular)</span>
                  <input type="file" accept="image/*" onChange={handleBannerChange} hidden />
                </label>
              ) : (
                <div className={styles.previewArea}>
                  <img src={bannerPreview} alt="Portada de la comunidad" className={styles.imagePreviewBanner} />
                  <button className={styles.btnRemoveImage} onClick={() => { setBannerFile(null); setBannerPreview(null) }}><X size={16}/></button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={styles.footer} style={{ display: 'flex', justifyContent: comunidadToEdit ? 'space-between' : 'flex-end', width: '100%' }}>
          {comunidadToEdit && (
            <button className={styles.btnCancelar} style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }} onClick={handleEliminar} disabled={enviando}>
              Eliminar
            </button>
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className={styles.btnCancelar} onClick={onClose} disabled={enviando}>Cancelar</button>
            <button className={styles.btnGuardar} onClick={handleCrear} disabled={enviando || !nombre.trim()}>
              {enviando ? 'Guardando...' : (comunidadToEdit ? 'Guardar Cambios' : 'Crear Comunidad')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
