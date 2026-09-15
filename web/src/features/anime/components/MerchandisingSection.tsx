import React, { useState, useEffect } from 'react'
import styles from './MerchandisingSection.module.css'
import { ShoppingBag, ExternalLink, Loader2, Book, Box, Shirt, Image as ImageIcon, ChevronDown, ChevronUp } from 'lucide-react'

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

interface MerchandisingSectionProps {
  tituloAnime: string
  imagenAnime?: string
  tags?: string[]
  items?: MerchandisingItem[]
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

export const MerchandisingSection: React.FC<MerchandisingSectionProps> = ({
  tituloAnime,
  imagenAnime,
  tags,
  items,
}) => {
  const [productos, setProductos] = useState<MerchandisingItem[]>(items || [])
  const [cargando, setCargando] = useState(!items)
  const [error, setError] = useState(false)
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (items && items.length > 0) {
      setProductos(items)
      setCargando(false)
      return
    }

    const fetchMerchandising = async () => {
      try {
        setCargando(true)
        const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000'
        const res = await fetch(`${baseUrl}/api/merchandising/search?q=${encodeURIComponent(tituloAnime)}&img=${encodeURIComponent(imagenAnime || '')}&limit=20`)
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
  }, [tituloAnime, items])

  if ((error && productos.length === 0) || (!cargando && productos.length === 0)) {
    return null
  }

  const mangas = productos.filter(p => p.categoria === 'mangas' || (!p.categoria && p.tipoCss === 'itemManga'))
  const posters = productos.filter(p => p.categoria === 'posters' || (!p.categoria && p.tipoCss === 'itemPoster'))
  const figuras = productos.filter(p => p.categoria === 'figuras' || (!p.categoria && p.tipoCss === 'itemFigura'))
  const ropa = productos.filter(p => p.categoria === 'ropa' || (!p.categoria && p.tipoCss === 'itemCamiseta'))

  const categorias = [
    { id: 'mangas', titulo: 'Mangas y Novelas Ligeras', icon: <Book size={18} />, items: mangas },
    { id: 'posters', titulo: 'Pósters y Arte', icon: <ImageIcon size={18} />, items: posters },
    { id: 'ropa', titulo: 'Ropa y Accesorios', icon: <Shirt size={18} />, items: ropa },
    { id: 'figuras', titulo: 'Figuras y Coleccionables', icon: <Box size={18} />, items: figuras },
  ].filter(c => c.items.length > 0)

  const toggleExpand = (catId: string) => {
    setExpandedCats(prev => ({ ...prev, [catId]: !prev[catId] }))
  }

  return (
    <section className={styles.section}>
      <div className={styles.header} style={{ marginBottom: '16px' }}>
        <h3 className={styles.sectionTitle}>MERCHANDISING</h3>
        <span className={styles.afiliadoBadge}>OFICIAL</span>
      </div>

      {cargando && productos.length === 0 ? (
        <div className={styles.loadingState}>
          <Loader2 className={styles.spinner} size={24} />
          <span>Buscando productos en tiendas asociadas...</span>
        </div>
      ) : (
        categorias.map(cat => {
          const isExpanded = expandedCats[cat.id]
          const itemsToShow = isExpanded ? cat.items : cat.items.slice(0, 4)
          const hasMore = cat.items.length > 4

          return (
            <div key={cat.id} className={styles.categoryGroup}>
              <div className={styles.categoryHeader}>
                {cat.icon}
                <h4 className={styles.categoryTitle}>{cat.titulo}</h4>
              </div>

              <div className={isExpanded ? styles.grid : styles.slider}>
                {itemsToShow.map((item, i) => {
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
                          <img src={item.imagen} alt={item.titulo} />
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

              {hasMore && (
                <div className={styles.verMasBtnWrap}>
                  <button onClick={() => toggleExpand(cat.id)} className={styles.verMasBtn}>
                    {isExpanded ? (
                      <>Colapsar <ChevronUp size={14} /></>
                    ) : (
                      <>Ver todos los productos ({cat.items.length}) <ChevronDown size={14} /></>
                    )}
                  </button>
                </div>
              )}
            </div>
          )
        })
      )}
    </section>
  )
}
