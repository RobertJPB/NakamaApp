import React, { useState, useEffect, useCallback } from 'react'
import { Layout } from '../../../components/shared/Layout'
import {
  Search, Box, Book, Shirt, Image as ImageIcon, Music,
  ShoppingBag, ExternalLink, Loader2, LayoutGrid,
  List, Tag, ChevronLeft, ChevronRight, Store,
} from 'lucide-react'
import styles from './TiendaGeneralPage.module.css'

const TIENDA_COLORS: Record<string, string> = {
  amazon: '#ff9900', 'amazon.co.jp': '#ff9900', 'amazon (proxy)': '#ff9900',
  ebay: '#86B817', crunchyroll: '#f47521', 'crunchyroll store (proxy)': '#f47521',
  'apple music (ost)': '#fa243c', default: 'var(--color-acento)',
}

/** Elimina emojis de bandera legacy que pudieron quedar en la BD */
const cleanTitle = (t: string) => t.replace(/\s*[\u{1F1E6}-\u{1F1FF}]{2}/gu, '').trim()

const CATEGORIAS = [
  { id: '',        label: 'Todo',     icon: <Store   size={13} /> },
  { id: 'figuras', label: 'Figuras',  icon: <Box     size={13} /> },
  { id: 'mangas',  label: 'Mangas',   icon: <Book    size={13} /> },
  { id: 'ropa',    label: 'Ropa',     icon: <Shirt   size={13} /> },
  { id: 'posters', label: 'Pósters',  icon: <ImageIcon size={13} /> },
  { id: 'musica',  label: 'Música',   icon: <Music   size={13} /> },
]

interface Item {
  id: string
  titulo: string
  precio?: string
  imagenUrl?: string
  url: string
  tienda?: string
  categoria?: string
  animeTitulo?: string
}

interface ApiResponse {
  data: Item[]
  total: number
  page: number
  pages: number
}

export const TiendaGeneralPage: React.FC = () => {
  const [items, setItems]         = useState<Item[]>([])
  const [total, setTotal]         = useState(0)
  const [pages, setPages]         = useState(1)
  const [page, setPage]           = useState(1)
  const [cargando, setCargando]   = useState(true)
  const [search, setSearch]       = useState('')
  const [categoria, setCategoria] = useState('')
  const [viewMode, setViewMode]   = useState<'grid' | 'list'>('grid')
  // URLs de imágenes rotas — se muestra un icono en su lugar
  const [brokenImgs, setBrokenImgs] = useState<Set<string>>(new Set())
  const markBroken = (url: string) =>
    setBrokenImgs(prev => new Set([...prev, url]))

  // Tendencias state
  const [tendencias, setTendencias] = useState<Item[]>([])
  const [cargandoTendencias, setCargandoTendencias] = useState(true)

  // Debounce del search
  const [debouncedSearch, setDebouncedSearch] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350)
    return () => clearTimeout(t)
  }, [search])

  // Resetear página al cambiar filtros
  useEffect(() => { setPage(1) }, [debouncedSearch, categoria])

  const fetchItems = useCallback(async () => {
    try {
      setCargando(true)
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000'
      const params = new URLSearchParams({
        page:  String(page),
        limit: '48',
        ...(debouncedSearch && { q: debouncedSearch }),
        ...(categoria       && { categoria }),
      })
      const res = await fetch(`${baseUrl}/api/merchandising/all?${params}`)
      if (!res.ok) throw new Error('fetch failed')
      const json: ApiResponse = await res.json()
      setItems(json.data)
      setTotal(json.total)
      setPages(json.pages)
    } catch {
      setItems([])
    } finally {
      setCargando(false)
    }
  }, [page, debouncedSearch, categoria])

  useEffect(() => { fetchItems() }, [fetchItems])

  const fetchTendencias = useCallback(async () => {
    try {
      setCargandoTendencias(true)
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000'
      const res = await fetch(`${baseUrl}/api/merchandising/tendencias`)
      if (!res.ok) throw new Error('fetch failed')
      const json = await res.json()
      setTendencias(json.data)
    } catch {
      setTendencias([])
    } finally {
      setCargandoTendencias(false)
    }
  }, [])

  useEffect(() => { fetchTendencias() }, [fetchTendencias])

  const renderPageNumbers = () => {
    const nums: number[] = []
    const range = 2
    for (let i = Math.max(1, page - range); i <= Math.min(pages, page + range); i++) {
      nums.push(i)
    }
    return nums.map(n => (
      <button
        key={n}
        className={`${styles.pageBtn} ${n === page ? styles.pageBtnActive : ''}`}
        onClick={() => setPage(n)}
      >{n}</button>
    ))
  }

  return (
    <Layout>
      <div className={styles.page}>

        {/* ── HEADER ── */}
        <div className={styles.header}>
          <div className={styles.headerTop}>
            <div className={styles.pageTitleBlock}>
              <h1>Tienda General</h1>
              <p>Todos los productos de merchandising de la plataforma</p>
            </div>
          </div>

          {/* Toolbar */}
          <div className={styles.toolbar}>
            {/* Fila 1: buscador + toggle de vista */}
            <div className={styles.toolbarRow1}>
              <div className={styles.searchWrap}>
                <Search size={15} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Buscar producto o anime..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className={styles.searchInput}
                />
              </div>

              <div className={styles.rightControls}>
                <span className={styles.statsChip}>
                  <Tag size={12} /> {total} producto{total !== 1 ? 's' : ''}
                </span>
                <div className={styles.viewToggle}>
                  <button
                    className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
                    onClick={() => setViewMode('grid')} title="Cuadrícula"
                  ><LayoutGrid size={14} /></button>
                  <button
                    className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
                    onClick={() => setViewMode('list')} title="Lista"
                  ><List size={14} /></button>
                </div>
              </div>
            </div>

            {/* Fila 2: filtros de categoría (scroll horizontal en móvil) */}
            <div className={styles.toolbarRow2}>
              <div className={styles.catFilters}>
                {CATEGORIAS.map(cat => (
                  <button
                    key={cat.id}
                    className={`${styles.catBtn} ${categoria === cat.id ? styles.catBtnActive : ''}`}
                    onClick={() => setCategoria(cat.id)}
                  >
                    {cat.icon}
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── CONTENT ── */}
        <div className={styles.content}>
          {/* ── TENDENCIAS SECTION ── */}
          {!cargandoTendencias && tendencias.length > 0 && !search && !categoria && page === 1 && (
            <div className={styles.tendenciasSection}>
              <h2 className={styles.sectionTitle}><span className={styles.emoji}>🔥 </span>En Tendencia</h2>
              <div className={styles.tendenciasGrid}>
                {tendencias.filter(item => item.imagenUrl && !brokenImgs.has(item.imagenUrl)).map(item => {
                  const tiendaColor = TIENDA_COLORS[(item.tienda || '').toLowerCase()] || TIENDA_COLORS.default
                  return (
                    <div key={item.id} className={styles.cardWrap}>
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className={styles.card}>
                        <div className={styles.cardImg}>
                          <img
                            src={item.imagenUrl}
                            alt={item.titulo}
                            loading="lazy"
                            onError={() => markBroken(item.imagenUrl!)}
                          />
                          {item.categoria && (
                            <span className={styles.catBadge}>{item.categoria}</span>
                          )}
                          {item.animeTitulo && (
                            <span className={styles.animeBadge}>{item.animeTitulo}</span>
                          )}
                        </div>
                        <div className={styles.cardBody}>
                          <p className={styles.cardTitle}>{cleanTitle(item.titulo)}</p>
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
                    </div>
                  )
                })}
              </div>
              <h2 className={styles.sectionTitle} style={{ marginTop: '2rem' }}><span className={styles.emoji}>📦 </span>Todos los Productos</h2>
            </div>
          )}

          {cargando ? (
            <div className={styles.loadingState}>
              <Loader2 size={28} className={styles.spinner} />
              <p>Cargando productos...</p>
            </div>
          ) : items.length === 0 ? (
            <div className={styles.emptyState}>
              <ShoppingBag size={44} strokeWidth={1.4} />
              <p>No hay productos{search ? ` para "${search}"` : ''}.</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className={styles.grid}>
              {items.filter(item => item.imagenUrl && !brokenImgs.has(item.imagenUrl)).map(item => {
                const tiendaColor = TIENDA_COLORS[(item.tienda || '').toLowerCase()] || TIENDA_COLORS.default
                return (
                  <div key={item.id} className={styles.cardWrap}>
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className={styles.card}>
                      <div className={styles.cardImg}>
                        <img
                          src={item.imagenUrl}
                          alt={item.titulo}
                          loading="lazy"
                          onError={() => markBroken(item.imagenUrl!)}
                        />
                        {item.categoria && (
                          <span className={styles.catBadge}>{item.categoria}</span>
                        )}
                        {item.animeTitulo && (
                          <span className={styles.animeBadge}>{item.animeTitulo}</span>
                        )}
                      </div>
                      <div className={styles.cardBody}>
                        <p className={styles.cardTitle}>{cleanTitle(item.titulo)}</p>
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
                  </div>
                )
              })}
            </div>
          ) : (
            <div className={styles.listView}>
              {items.filter(item => item.imagenUrl && !brokenImgs.has(item.imagenUrl)).map(item => {
                const tiendaColor = TIENDA_COLORS[(item.tienda || '').toLowerCase()] || TIENDA_COLORS.default
                return (
                  <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className={styles.listCard}>
                    <div className={styles.listImage}>
                      <img
                        src={item.imagenUrl}
                        alt={item.titulo}
                        loading="lazy"
                        onError={() => markBroken(item.imagenUrl!)}
                      />
                    </div>
                    <div className={styles.listInfo}>
                      <span className={styles.listTitle}>{cleanTitle(item.titulo)}</span>
                      {item.animeTitulo && (
                        <span className={styles.listAnime}>{item.animeTitulo}</span>
                      )}
                      {item.tienda && (
                        <span className={styles.listStore} style={{ color: tiendaColor }}>{item.tienda}</span>
                      )}
                    </div>
                    <div className={styles.listRight}>
                      {item.precio && <span className={styles.listPrice}>{item.precio}</span>}
                      <ExternalLink size={13} className={styles.extIcon} />
                    </div>
                  </a>
                )
              })}
            </div>
          )}

          {/* ── PAGINACIÓN ── */}
          {!cargando && pages > 1 && (
            <div className={styles.pagination}>
              <button
                className={styles.pageBtn}
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
              ><ChevronLeft size={15} /></button>

              {page > 3 && <><button className={styles.pageBtn} onClick={() => setPage(1)}>1</button><span style={{ color: 'var(--color-texto-muted)' }}>…</span></>}
              {renderPageNumbers()}
              {page < pages - 2 && <><span style={{ color: 'var(--color-texto-muted)' }}>…</span><button className={styles.pageBtn} onClick={() => setPage(pages)}>{pages}</button></>}

              <button
                className={styles.pageBtn}
                disabled={page >= pages}
                onClick={() => setPage(p => p + 1)}
              ><ChevronRight size={15} /></button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
