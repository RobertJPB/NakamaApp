import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import toast from 'react-hot-toast'
import { Pencil, X, ShoppingBag, Loader2, Trash2, Save } from 'lucide-react'
import styles from '../pages/AnimeTiendaPage.module.css'
import { MerchandisingItem } from '../pages/AnimeTiendaPage'

interface EditModalProps {
  item: MerchandisingItem
  onClose: () => void
  onSaved: (updated: MerchandisingItem) => void
  onDeleted: (id: string) => void
}

export const EditMerchModal: React.FC<EditModalProps> = ({ item, onClose, onSaved, onDeleted }) => {
  const [form, setForm] = useState({
    titulo: item.titulo,
    precio: item.precio || '',
    imagenUrl: item.imagen || '',
    url: item.url,
    tienda: item.tienda || '',
    categoria: item.categoria || 'figuras',
  })

  const saveMutation = useMutation({
    mutationFn: async (payload: any) => {
      await api.put(`/api/admin/merchandising/${item.id}`, payload)
    },
    onSuccess: (_, payload) => {
      toast.success('Producto actualizado')
      onSaved({
        ...item,
        titulo: payload.titulo,
        precio: payload.precio,
        imagen: payload.imagenUrl,
        url: payload.url,
        tienda: payload.tienda,
        categoria: payload.categoria as MerchandisingItem['categoria'],
      })
      onClose()
    },
    onError: () => toast.error('Error al guardar')
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/api/admin/merchandising/${item.id}`)
    },
    onSuccess: () => {
      toast.success('Producto eliminado')
      onDeleted(item.id!)
      onClose()
    },
    onError: () => toast.error('Error al eliminar')
  })

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    saveMutation.mutate({
      titulo: form.titulo,
      precio: form.precio,
      imagenUrl: form.imagenUrl,
      url: form.url,
      tienda: form.tienda,
      categoria: form.categoria,
    })
  }

  const handleDelete = () => {
    if (!window.confirm('¿Eliminar este producto de la tienda?')) return
    deleteMutation.mutate()
  }

  return (
    <div role="button" tabIndex={0} className={styles.modalOverlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.editModal}>
        <div className={styles.editModalHeader}>
          <div className={styles.editModalTitle}>
            <Pencil size={14} />
            <span>Editar producto</span>
          </div>
          <button className={styles.editModalClose} onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={handleSave} className={styles.editForm}>
          <div className={styles.editFormRow}>
            {/* Preview de imagen */}
            <div className={styles.editPreview}>
              {form.imagenUrl ? (
                <img src={form.imagenUrl} alt="Preview" className={styles.editPreviewImg} />
              ) : (
                <ShoppingBag size={32} className={styles.noImg} />
              )}
            </div>
            <div className={styles.editFields}>
              <div className={styles.editGroup}>
                <label>Nombre del producto</label>
                <input
                  required
                  value={form.titulo}
                  onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
                  placeholder="Figura Eren Yeager..."
                  className={styles.editInput}
                />
              </div>
              <div className={styles.editGroupRow}>
                <div className={styles.editGroup}>
                  <label>Precio</label>
                  <input
                    value={form.precio}
                    onChange={e => setForm(f => ({ ...f, precio: e.target.value }))}
                    placeholder="$29.99"
                    className={styles.editInput}
                  />
                </div>
                <div className={styles.editGroup}>
                  <label>Tienda</label>
                  <input
                    value={form.tienda}
                    onChange={e => setForm(f => ({ ...f, tienda: e.target.value }))}
                    placeholder="Amazon"
                    className={styles.editInput}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className={styles.editGroup}>
            <label>URL de imagen</label>
            <input
              type="url"
              value={form.imagenUrl}
              onChange={e => setForm(f => ({ ...f, imagenUrl: e.target.value }))}
              placeholder="https://..."
              className={styles.editInput}
            />
          </div>

          <div className={styles.editGroup}>
            <label>URL de compra</label>
            <input
              required
              type="url"
              value={form.url}
              onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
              placeholder="https://amazon.com/..."
              className={styles.editInput}
            />
          </div>

          <div className={styles.editGroup}>
            <label>Categoría</label>
            <select
              value={form.categoria}
              onChange={e => setForm(f => ({ ...f, categoria: e.target.value as "mangas" | "posters" | "figuras" | "ropa" }))}
              className={styles.editSelect}
            >
              <option value="figuras">Figuras y Coleccionables</option>
              <option value="mangas">Mangas y Novelas</option>
              <option value="ropa">Ropa y Accesorios</option>
              <option value="posters">Pósters y Arte</option>
            </select>
          </div>

          <div className={styles.editActions}>
            <button
              type="button"
              className={styles.editBtnDelete}
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? <Loader2 size={14} className={styles.spinner} /> : <Trash2 size={14} />}
              Eliminar
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className={styles.editBtnCancel} onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className={styles.editBtnSave} disabled={saveMutation.isPending}>
                {saveMutation.isPending ? <Loader2 size={14} className={styles.spinner} /> : <Save size={14} />}
                Guardar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
