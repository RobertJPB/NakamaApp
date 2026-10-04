import React, { useState, useEffect, useMemo } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { Layout } from '../../../components/shared/Layout'
import { useAnimeDetalle } from '../../../hooks/useAnime'
import { useAuth } from '../../../hooks/useAuth'
import { api } from '../../../lib/axios'
import toast from 'react-hot-toast'
import {
  Search, Book, Box, Shirt, Image as ImageIcon, Music,
  ShoppingBag, ExternalLink, ArrowLeft, Loader2,
  LayoutGrid, List, Tag, Store, Pencil, X, Save, Trash2
} from 'lucide-react'
import styles from './AnimeTiendaPage.module.css'
import { EditMerchModal } from '../components/EditMerchModal'

export interface MerchandisingItem {
  id?: string
  titulo: string
  descripcion?: string
  precio?: string
  imagen?: string
  url: string
  tienda?: string
  tipoCss?: string
  categoria?: 'mangas' | 'posters' | 'figuras' | 'ropa'
  lang?: 'en' | 'es'
}

const TIENDA_COLORS: Record<string, string> = {
  'amazon (proxy)': '#ff9900',
  amazon: '#ff9900',
  'amazon.co.jp': '#ff9900',
  ebay: '#86B817',
  crunchyroll: '#f47521',
  'crunchyroll store (proxy)': '#f47521',
  'apple music (ost)': '#fa243c',
  default: 'var(--color-acento)',
}

const CATEGORIAS_DEF = [
  { id: 'todos', label: 'Todo', icon: <LayoutGrid size={14} /> },
  { id: 'figuras', label: 'Figuras', icon: <Box size={14} /> },
  { id: 'mangas_es', label: 'Mangas ES', icon: <Book size={14} /> },
  { id: 'mangas_en', label: 'Mangas EN', icon: <Book size={14} /> },
  { id: 'ropa', label: 'Ropa', icon: <Shirt size={14} /> },
  { id: 'posters', label: 'Pósters', icon: <ImageIcon size={14} /> },
  { id: 'musica', label: 'Música', icon: <Music size={14} /> },
]

// import { EditMerchModal } from '../components/EditMerchModal'

// ── Página principal ───────────────────────────────────────────────────────
export const AnimeTiendaPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { detalle, cargando: animeCargando } = useAnimeDetalle(id ?? null)
  const { usuario } = useAuth()
  const isAdmin = usuario?.rol === 'ADMIN'

  const { initialItems } = location.state || {}

  const [productos, setProductos] = useState<MerchandisingItem[]>(initialItems || [])
  const [cargando, setCargando] = useState(!initialItems || initialItems.length === 0)
  const [error, setError] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoriaActiva, setCategoriaActiva] = useState<string>('todos')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [editingItem, setEditingItem] = useState<MerchandisingItem | null>(null)

  useEffect(() => {
    if (initialItems && initialItems.length > 0) {
      setCargando(false)
      return
    }
    if (!detalle?.anime?.titulo) return

    const fetchMerchandising = async () => {
      try {
        setCargando(true)
        const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000'
        const res = await fetch(
          `${baseUrl}/api/merchandising/search?q=${encodeURIComponent(detalle.anime.titulo)}&img=${encodeURIComponent(detalle.anime.imagenUrl || '')}&limit=50`
        )
        if (!res.ok) throw new Error('Error fetching merch')
        const data = await res.json()
        if (data?.data) setProductos(data.data)
      } catch {
        setError(true)
      } finally {
        setCargando(false)
      }
    }

    fetchMerchandising()
  }, [detalle?.anime?.titulo, detalle?.anime?.imagenUrl, initialItems])

  const sanitizedProductos = useMemo(() => {
    return productos.map(p => {
      let lang = p.lang
      let titulo = p.titulo

      // Limpiar siempre las banderas del título (vengan del backend o no)
      titulo = titulo.replace(/🇪🇸/g, '').replace(/🇺🇸/g, '').trim()

      // Si no hay lang, intentar inferirlo del título original
      if (!lang && p.categoria === 'mangas') {
        const orig = p.titulo
        if (orig.includes('🇪🇸') || orig.endsWith(' es')) {
          lang = 'es'
        } else if (orig.includes('🇺🇸') || orig.endsWith(' us')) {
          lang = 'en'
        }
      }

      return { ...p, lang, titulo }
    })
  }, [productos])

  const filtered = useMemo(() => {
    let list = sanitizedProductos
    if (categoriaActiva !== 'todos') {
      list = list.filter(p => {
        const pCat = p.categoria || ({ itemManga: 'mangas', itemPoster: 'posters', itemFigura: 'figuras', itemCamiseta: 'ropa', itemCD: 'musica' }[p.tipoCss || ''])

        if (categoriaActiva === 'mangas_es') return pCat === 'mangas' && p.lang === 'es'
        if (categoriaActiva === 'mangas_en') return pCat === 'mangas' && p.lang === 'en'
        
        return pCat === categoriaActiva
      })
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase()
      list = list.filter(
        p =>
          p.titulo.toLowerCase().includes(q) ||
          (p.tienda || '').toLowerCase().includes(q)
      )
    }
    return list.sort((a, b) => {
      const order: Record<string, number> = { figuras: 1, mangas: 2, ropa: 3, posters: 4, musica: 5 }
      const catA = a.categoria || ({ itemManga: 'mangas', itemPoster: 'posters', itemFigura: 'figuras', itemCamiseta: 'ropa', itemCD: 'musica' }[a.tipoCss || '']) || 'figuras'
      const catB = b.categoria || ({ itemManga: 'mangas', itemPoster: 'posters', itemFigura: 'figuras', itemCamiseta: 'ropa', itemCD: 'musica' }[b.tipoCss || '']) || 'figuras'
      return (order[catA] || 99) - (order[catB] || 99)
    })
  }, [sanitizedProductos, categoriaActiva, searchTerm])

  const counts = useMemo(() => {
    const c: Record<string, number> = { todos: sanitizedProductos.length }
    sanitizedProductos.forEach(p => {
      const cat =
        p.categoria ||
        ({ itemManga: 'mangas', itemPoster: 'posters', itemFigura: 'figuras', itemCamiseta: 'ropa', itemCD: 'musica' }[
          p.tipoCss || ''
        ] as string | undefined)
      if (cat) {
        if (cat === 'mangas') {
          if (p.lang === 'es') c['mangas_es'] = (c['mangas_es'] || 0) + 1
          if (p.lang === 'en') c['mangas_en'] = (c['mangas_en'] || 0) + 1
        } else {
          c[cat] = (c[cat] || 0) + 1
        }
      }
    })
    return c
  }, [sanitizedProductos])

  // Actualizar un producto en el estado local tras edición
  const handleSaved = (updated: MerchandisingItem) => {
    setProductos(prev => prev.map(p => p.id === updated.id ? updated : p))
  }

  // Eliminar un producto del estado local tras borrado
  const handleDeleted = (deletedId: string) => {
    setProductos(prev => prev.filter(p => p.id !== deletedId))
  }

  const anime = detalle?.anime
  const isLoading = cargando || animeCargando

  const renderCard = (item: MerchandisingItem, i: number) => {
    const tiendaKey = (item.tienda || '').toLowerCase()
    const tiendaColor = TIENDA_COLORS[tiendaKey] || TIENDA_COLORS.default
    const canEdit = isAdmin && !!item.id

    if (viewMode === 'list') {
      return (
        <div key={i} className={styles.listCardWrap}>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.listCard}
          >
            <div className={styles.listImage}>
              {item.imagen ? (
                <img src={item.imagen} alt={item.titulo} loading="lazy" />
              ) : (
                <ShoppingBag size={20} className={styles.noImg} />
              )}
            </div>
            <div className={styles.listInfo}>
              <span className={styles.listTitle}>
                {item.titulo}
              </span>
              {item.tienda && (
                <span className={styles.listStore} style={{ color: tiendaColor }}>
                  {item.tienda}
                </span>
              )}
            </div>
            <div className={styles.listRight}>
              {item.precio && <span className={styles.listPrice}>{item.precio}</span>}
              <ExternalLink size={13} className={styles.extIcon} />
            </div>
          </a>
          {canEdit && (
            <button
              className={styles.listEditBtn}
              onClick={() => setEditingItem(item)}
              title="Editar producto"
            >
              <Pencil size={13} />
            </button>
          )}
        </div>
      )
    }

    return (
      <div key={i} className={styles.cardWrap}>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.card}
        >
          <div className={`${styles.cardImg} ${item.tipoCss ? styles[item.tipoCss] : ''}`}>
            {item.imagen ? (
              <img 
                src={item.imagen} 
                alt={item.titulo} 
                loading="lazy" 
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const svg = document.createElement('div');
                  svg.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--color-texto-muted); opacity: 0.4;"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';
                  e.currentTarget.parentElement?.appendChild(svg.firstChild as Node);
                }}
              />
            ) : (
              <ShoppingBag size={24} className={styles.noImg} />
            )}
          </div>
          <div className={styles.cardBody}>
            <p className={styles.cardTitle}>
              {item.titulo}
            </p>
            <div className={styles.cardMeta}>
              {item.precio && <span className={styles.cardPrice}>{item.precio}</span>}
              {item.tienda && (
                <span className={styles.cardStore} style={{ color: tiendaColor }}>
                  {item.tienda}
                  <ExternalLink size={9} style={{ marginLeft: 2 }} />
                </span>
              )}
            </div>
          </div>
        </a>

        {/* Botón de edición — solo admins, solo items de BD (tienen id) */}
        {canEdit && (
          <button
            className={styles.cardEditBtn}
            onClick={e => { e.preventDefault(); setEditingItem(item) }}
            title="Editar producto"
          >
            <Pencil size={12} />
          </button>
        )}
      </div>
    )
  }

  return (
    <Layout>
      <div className={styles.page}>

        {/* ── HEADER ── */}
        <div className={styles.header}>
          <div className={styles.headerTop}>
            <button className={styles.backBtn} onClick={() => navigate(-1)}>
              <ArrowLeft size={16} />
              <span>Volver</span>
            </button>
            <div className={styles.pageIcon}>
              {anime?.imagenUrl ? (
                <img src={anime.imagenUrl} alt={anime.titulo} className={styles.animeThumb} />
              ) : (
                <Store size={22} />
              )}
            </div>
            <div className={styles.pageTitleBlock}>
              <h1>Tienda oficial</h1>
              <p>{anime?.titulo || 'Cargando catálogo...'}</p>
            </div>
          </div>
        </div>

        {/* ── TOOLBAR ── */}
        <div className={styles.toolbar}>
          <div className={styles.toolbarRow1}>
            <div className={styles.searchWrap}>
              <Search size={15} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Buscar productos..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className={styles.searchInput}
              />
            </div>

            <div className={styles.rightControls}>
              <div className={styles.statsChip}>
                <Tag size={13} />
                <span>{filtered.length} producto{filtered.length !== 1 ? 's' : ''}</span>
              </div>
              <div className={styles.viewToggle}>
                <button
                  className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
                  onClick={() => setViewMode('grid')}
                  title="Vista cuadrícula"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
                  onClick={() => setViewMode('list')}
                  title="Vista lista"
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>

          <div className={styles.toolbarRow2}>
            <div className={styles.catFilters}>
              {CATEGORIAS_DEF.map(cat => (
                <button
                  key={cat.id}
                  className={`${styles.catBtn} ${categoriaActiva === cat.id ? styles.catBtnActive : ''}`}
                  onClick={() => setCategoriaActiva(cat.id)}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                  {counts[cat.id] != null && counts[cat.id] > 0 && (
                    <span className={styles.catCount}>{counts[cat.id]}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── CONTENT ── */}
        <div className={styles.content}>


          {isLoading ? (
            <div className={styles.loadingState}>
              <Loader2 className={styles.spinner} size={28} />
              <p>Buscando productos...</p>
            </div>
          ) : error ? (
            <div className={styles.emptyState}>
              <ShoppingBag size={40} strokeWidth={1.5} />
              <p>No se pudo cargar el catálogo.</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className={styles.emptyState}>
              <ShoppingBag size={40} strokeWidth={1.5} />
              <p>Sin resultados{searchTerm ? ` para "${searchTerm}"` : ''}.</p>
            </div>
          ) : (
            <div className={viewMode === 'grid' ? styles.grid : styles.listView}>
              {filtered.map((item, i) => renderCard(item, i))}
            </div>
          )}
        </div>
      </div>

      {/* ── MODAL DE EDICIÓN ── */}
      {editingItem && (
        <EditMerchModal
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      )}
    </Layout>
  )
}
