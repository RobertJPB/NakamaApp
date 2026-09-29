import React, { useState } from 'react'
import { api } from '../../../lib/axios'
import { Layout } from '../../../components/shared/Layout'
import { Plus, Edit2, Trash2, Search, Tag, Image as ImageIcon, Link as LinkIcon, Save, X } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import styles from './AdminMerchPage.module.css'
import toast from 'react-hot-toast'

interface MerchItem {
  id: string
  animeTitulo: string
  titulo: string
  precio: string
  imagenUrl: string
  url: string
  tienda: string
  categoria: string
  creadoEn: string
}

export const AdminMerchPage = () => {
  const [filterAnime, setFilterAnime] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<Partial<MerchItem> | null>(null)
  const queryClient = useQueryClient()

  const { data: items = [], isLoading: loading } = useQuery({
    queryKey: ['admin-merch', filterAnime],
    queryFn: async () => {
      const res = await api.get('/api/admin/merchandising', {
        params: { anime: filterAnime || undefined }
      })
      return res.data.data as MerchItem[]
    }
  })

  const saveMutation = useMutation({
    mutationFn: async (item: Partial<MerchItem>) => {
      if (item.id) {
        await api.put(`/api/admin/merchandising/${item.id}`, item)
      } else {
        await api.post('/api/admin/merchandising', item)
      }
    },
    onSuccess: (_, item) => {
      toast.success(item.id ? 'Producto actualizado' : 'Producto creado')
      setIsModalOpen(false)
      queryClient.invalidateQueries({ queryKey: ['admin-merch'] })
    },
    onError: () => toast.error('Error al guardar el producto')
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/admin/merchandising/${id}`)
    },
    onSuccess: () => {
      toast.success('Producto eliminado')
      queryClient.invalidateQueries({ queryKey: ['admin-merch'] })
    },
    onError: () => toast.error('Error al eliminar')
  })

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingItem?.animeTitulo || !editingItem?.titulo || !editingItem?.url) {
      return toast.error('Faltan campos requeridos')
    }
    saveMutation.mutate(editingItem)
  }

  const handleDelete = (id: string) => {
    if (!window.confirm('¿Eliminar este producto?')) return
    deleteMutation.mutate(id)
  }

  const openModal = (item?: MerchItem) => {
    setEditingItem(item || {
      animeTitulo: filterAnime || '',
      titulo: '',
      precio: '',
      imagenUrl: '',
      url: '',
      tienda: 'Amazon',
      categoria: 'figuras'
    })
    setIsModalOpen(true)
  }

  return (
    <Layout>
      <div className={styles.adminContainer}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Panel de Merchandising</h1>
            <p className={styles.subtitle}>Gestiona los productos de la Tienda Otaku</p>
          </div>
          <button className={styles.btnPrimary} onClick={() => openModal()}>
            <Plus size={18} /> Nuevo Producto
          </button>
        </div>

        <div className={styles.filters}>
          <div className={styles.searchBox}>
            <Search size={18} className={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Filtrar por Anime..." 
              value={filterAnime}
              onChange={e => setFilterAnime(e.target.value)}
              className={styles.searchInput}
            />
          </div>
        </div>

        {loading ? (
          <div className={styles.loadingState}>Cargando catálogo...</div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Imagen</th>
                  <th>Anime</th>
                  <th>Producto</th>
                  <th>Precio</th>
                  <th>Categoría</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={styles.emptyState}>No hay productos registrados</td>
                  </tr>
                ) : (
                  items.map(item => (
                    <tr key={item.id}>
                      <td>
                        {item.imagenUrl ? (
                          <img src={item.imagenUrl} alt="Preview" className={styles.thumb} />
                        ) : (
                          <div className={styles.thumbPlaceholder}><ImageIcon size={16}/></div>
                        )}
                      </td>
                      <td className={styles.fwBold}>{item.animeTitulo}</td>
                      <td>
                        <div className={styles.itemTitle}>{item.titulo}</div>
                        <a href={item.url} target="_blank" rel="noreferrer" className={styles.itemLink}>
                          <LinkIcon size={12} /> Ver en {item.tienda}
                        </a>
                      </td>
                      <td>{item.precio || '-'}</td>
                      <td><span className={styles.badge}>{item.categoria}</span></td>
                      <td>
                        <div className={styles.actions}>
                          <button onClick={() => openModal(item)} className={styles.btnIcon} title="Editar">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => handleDelete(item.id)} className={`${styles.btnIcon} ${styles.btnDanger}`} title="Eliminar">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && editingItem && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3>{editingItem.id ? 'Editar Producto' : 'Nuevo Producto'}</h3>
              <button onClick={() => setIsModalOpen(false)} className={styles.closeBtn}><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSave} className={styles.form}>
              <div className={styles.formGroup}>
                <label>Título del Anime (exacto o aproximado)</label>
                <input 
                  required
                  type="text" 
                  value={editingItem.animeTitulo || ''}
                  onChange={e => setEditingItem({...editingItem, animeTitulo: e.target.value})}
                  placeholder="ej. attack on titan"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Nombre del Producto</label>
                <input 
                  required
                  type="text" 
                  value={editingItem.titulo || ''}
                  onChange={e => setEditingItem({...editingItem, titulo: e.target.value})}
                  placeholder="ej. Figura Eren Yeager"
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Categoría</label>
                  <select 
                    value={editingItem.categoria || 'figuras'}
                    onChange={e => setEditingItem({...editingItem, categoria: e.target.value})}
                  >
                    <option value="mangas">Mangas / Novelas</option>
                    <option value="posters">Pósters / Arte</option>
                    <option value="figuras">Figuras</option>
                    <option value="ropa">Ropa / Accesorios</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label>Precio (ej. $45.99)</label>
                  <input 
                    type="text" 
                    value={editingItem.precio || ''}
                    onChange={e => setEditingItem({...editingItem, precio: e.target.value})}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>URL de la Imagen</label>
                <input 
                  type="url" 
                  value={editingItem.imagenUrl || ''}
                  onChange={e => setEditingItem({...editingItem, imagenUrl: e.target.value})}
                  placeholder="https://..."
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>URL de Compra</label>
                  <input 
                    required
                    type="url" 
                    value={editingItem.url || ''}
                    onChange={e => setEditingItem({...editingItem, url: e.target.value})}
                    placeholder="https://amazon.com/..."
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Tienda</label>
                  <input 
                    type="text" 
                    value={editingItem.tienda || ''}
                    onChange={e => setEditingItem({...editingItem, tienda: e.target.value})}
                    placeholder="Amazon, Crunchyroll..."
                  />
                </div>
              </div>

              <div className={styles.formActions}>
                <button type="button" onClick={() => setIsModalOpen(false)} className={styles.btnCancel}>Cancelar</button>
                <button type="submit" className={styles.btnPrimary} disabled={saveMutation.isPending}>
                  <Save size={16} /> {saveMutation.isPending ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  )
}
