import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { Layout } from '../../../components/shared/Layout'
import { useAnimeDetalle } from '../../../hooks/useAnime'
import { Search, Book, Box, Shirt, Image as ImageIcon, ShoppingBag, ExternalLink, ArrowLeft, Loader2 } from 'lucide-react'
import styles from './AnimeTiendaPage.module.css'

export interface MerchandisingItem {
  titulo: string
  descripcion?: string
  precio?: string
  imagen?: string
  url: string
  tienda?: string
  tipoCss?: string
  categoria?: 'mangas' | 'posters' | 'figuras' | 'ropa'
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

export const AnimeTiendaPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { detalle, cargando: animeCargando } = useAnimeDetalle(id ?? null)
  
  // Si venimos de la pagina de anime, podemos tener los items iniciales
  const { initialItems } = location.state || {}
  
  const [productos, setProductos] = useState<MerchandisingItem[]>(initialItems || [])
  const [cargando, setCargando] = useState(!initialItems)
  const [error, setError] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (initialItems && initialItems.length > 0) return
    if (!detalle?.anime?.titulo) return

    const fetchMerchandising = async () => {
      try {
        setCargando(true)
        const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000'
        const res = await fetch(`${baseUrl}/api/merchandising/search?q=${encodeURIComponent(detalle.anime.titulo)}&img=${encodeURIComponent(detalle.anime.imagenUrl || '')}&limit=50`)
        if (!res.ok) throw new Error('Error fetching merch')
        
        const data = await res.json()
        if (data && data.data) {
          setProductos(data.data)
        }
      } catch (err) {
        console.error(err)
        setError(true)
      } finally {
        setCargando(false)
      }
    }

    fetchMerchandising()
  }, [detalle?.anime?.titulo, detalle?.anime?.imagenUrl, initialItems])

  const filteredProducts = productos.filter(p => 
    p.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (p.tienda || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  const mangas = filteredProducts.filter(p => p.categoria === 'mangas' || (!p.categoria && p.tipoCss === 'itemManga'))
  const posters = filteredProducts.filter(p => p.categoria === 'posters' || (!p.categoria && p.tipoCss === 'itemPoster'))
  const figuras = filteredProducts.filter(p => p.categoria === 'figuras' || (!p.categoria && p.tipoCss === 'itemFigura'))
  const ropa = filteredProducts.filter(p => p.categoria === 'ropa' || (!p.categoria && p.tipoCss === 'itemCamiseta'))

  const categorias = [
    { id: 'mangas', titulo: 'Mangas y Novelas Ligeras', icon: <Book size={20} />, items: mangas },
    { id: 'posters', titulo: 'Pósters y Arte', icon: <ImageIcon size={20} />, items: posters },
    { id: 'ropa', titulo: 'Ropa y Accesorios', icon: <Shirt size={20} />, items: ropa },
    { id: 'figuras', titulo: 'Figuras y Coleccionables', icon: <Box size={20} />, items: figuras },
  ].filter(c => c.items.length > 0)

  return (
    <Layout>
      <div className={styles.pageContainer}>
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <button className={styles.backBtn} onClick={() => navigate(-1)} title="Volver">
              <ArrowLeft size={24} />
            </button>
            <div className={styles.titleInfo}>
              <h2>Tienda de {detalle?.anime?.titulo || 'Cargando...'}</h2>
              <p>Merchandising, figuras y ropa oficial</p>
            </div>
          </div>
          
          <div className={styles.searchBar}>
            <Search size={20} className={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Buscar figuras, mangas, ropa..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
              autoFocus
            />
          </div>
        </div>

        <div className={styles.content}>
          {(cargando || animeCargando) ? (
            <div className={styles.loadingState}>
              <Loader2 className={styles.spinner} size={32} />
              <p>Buscando merchandising en tiendas asociadas...</p>
            </div>
          ) : error ? (
            <div className={styles.emptyState}>
              <ShoppingBag size={48} />
              <p>Ocurrió un error al cargar el merchandising. Intenta nuevamente más tarde.</p>
            </div>
          ) : categorias.length === 0 ? (
            <div className={styles.emptyState}>
              <ShoppingBag size={48} />
              <p>No se encontraron productos para "{searchTerm}".</p>
            </div>
          ) : (
            categorias.map(cat => (
              <div key={cat.id} className={styles.categoryGroup}>
                <div className={styles.categoryHeader}>
                  {cat.icon}
                  <h3 className={styles.categoryTitle}>{cat.titulo}</h3>
                  <span style={{ color: 'var(--color-text-dim)', fontSize: '0.9rem', marginLeft: 8 }}>({cat.items.length})</span>
                </div>

                <div className={styles.grid}>
                  {cat.items.map((item, i) => {
                    const tiendaKey = (item.tienda || '').toLowerCase()
                    const tiendaColor = TIENDA_COLORS[tiendaKey] || TIENDA_COLORS.default

                    return (
                      <a
                        key={i}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.productCard}
                      >
                        <div className={`${styles.productImage} ${item.tipoCss ? styles[item.tipoCss] : ''}`}>
                          {item.imagen ? (
                            <img src={item.imagen} alt={item.titulo} loading="lazy" />
                          ) : (
                            <ShoppingBag size={32} className={styles.productIcon} />
                          )}
                        </div>
                        <div className={styles.productInfo}>
                          <span className={styles.productTitle} title={item.titulo}>{item.titulo}</span>
                          <div className={styles.productFooter}>
                            {item.precio && (
                              <span className={styles.productPrice}>{item.precio}</span>
                            )}
                            {item.tienda && (
                              <span className={styles.productStore} style={{ color: tiendaColor }}>
                                {item.tienda} <ExternalLink size={10} style={{ marginLeft: 2, display: 'inline-block' }} />
                              </span>
                            )}
                          </div>
                        </div>
                      </a>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Layout>
  )
}
