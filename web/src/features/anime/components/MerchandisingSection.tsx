import React, { useState, useEffect, useMemo } from 'react'
import styles from './MerchandisingSection.module.css'
import { ShoppingBag, ExternalLink, Loader2, Book, Box, Shirt, Image as ImageIcon, ChevronDown, ChevronUp, Store, TrendingUp } from 'lucide-react'
import { MerchandisingModal } from './MerchandisingModal'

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
  
  // Estados para la vista expandida (inline) y el Modal
  const [inlineExpanded, setInlineExpanded] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)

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
        const res = await fetch(`${baseUrl}/api/merchandising/search?q=${encodeURIComponent(tituloAnime)}&img=${encodeURIComponent(imagenAnime || '')}&limit=50`)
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
  }, [tituloAnime, items, imagenAnime])

  // Categorías base
  const mangas = productos.filter(p => p.categoria === 'mangas' || (!p.categoria && p.tipoCss === 'itemManga'))
  const posters = productos.filter(p => p.categoria === 'posters' || (!p.categoria && p.tipoCss === 'itemPoster'))
  const figuras = productos.filter(p => p.categoria === 'figuras' || (!p.categoria && p.tipoCss === 'itemFigura'))
  const ropa = productos.filter(p => p.categoria === 'ropa' || (!p.categoria && p.tipoCss === 'itemCamiseta'))

  const categorias = [
    { id: 'mangas', titulo: 'Mangas y Novelas Ligeras', icon: <Book size={18} />, items: mangas },
    { id: 'figuras', titulo: 'Figuras y Coleccionables', icon: <Box size={18} />, items: figuras },
    { id: 'ropa', titulo: 'Ropa y Accesorios', icon: <Shirt size={18} />, items: ropa },
    { id: 'posters', titulo: 'Pósters y Arte', icon: <ImageIcon size={18} />, items: posters },
  ].filter(c => c.items.length > 0)

  // Selección "En tendencia": 1 manga, 2 figuras, 2 ropa (o lo que haya disponible hasta 5 items)
  const tendenciaItems = useMemo(() => {
    const seleccion: MerchandisingItem[] = []
    if (mangas.length > 0) seleccion.push(mangas[0])
    
    const figsToAdd = Math.min(2, figuras.length)
    for(let i=0; i<figsToAdd; i++) seleccion.push(figuras[i])
      
    const ropaToAdd = Math.min(2, ropa.length)
    for(let i=0; i<ropaToAdd; i++) seleccion.push(ropa[i])
      
    // Si faltan para llegar a 5, rellenamos con posters o lo que sobre
    if (seleccion.length < 5) {
      const restantes = productos.filter(p => !seleccion.includes(p))
      const faltantes = 5 - seleccion.length
      seleccion.push(...restantes.slice(0, faltantes))
    }
    
    return seleccion
  }, [mangas, figuras, ropa, productos])

  if ((error && productos.length === 0) || (!cargando && productos.length === 0)) {
    return null
  }

  const renderProductCard = (item: MerchandisingItem, i: number, isInSlider: boolean = false) => {
    const tiendaKey = (item.tienda || '').toLowerCase()
    const tiendaColor = TIENDA_COLORS[tiendaKey] || TIENDA_COLORS.default

    return (
      <a
        key={i}
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.productCard}
        style={isInSlider ? { minWidth: 160, maxWidth: 160 } : {}}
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
  }

  return (
    <>
      <section className={styles.section}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h3 className={styles.sectionTitle}>MERCHANDISING</h3>
          </div>
          <button className={styles.headerRightBtn} onClick={() => setIsModalOpen(true)}>
            <Store size={14} /> Ver Tienda
          </button>
        </div>

        {cargando && productos.length === 0 ? (
          <div className={styles.loadingState}>
            <Loader2 className={styles.spinner} size={24} />
            <span>Buscando productos en tiendas asociadas...</span>
          </div>
        ) : (
          <>
            {!inlineExpanded ? (
              /* VISTA COLAPSADA: En tendencia */
              <div className={styles.categoryGroup}>
                <h4 className={styles.tendenciaTitle}><TrendingUp size={16} color="var(--color-acento)" /> En tendencia</h4>
                <div className={styles.slider}>
                  {tendenciaItems.map((item, i) => renderProductCard(item, i, true))}
                </div>
              </div>
            ) : (
              /* VISTA EXPANDIDA: Por categorías, max 6 */
              categorias.map(cat => {
                const itemsToShow = cat.items.slice(0, 6)
                return (
                  <div key={cat.id} className={styles.categoryGroup}>
                    <div className={styles.categoryHeader}>
                      {cat.icon}
                      <h4 className={styles.categoryTitle}>{cat.titulo}</h4>
                    </div>
                    <div className={styles.grid}>
                      {itemsToShow.map((item, i) => renderProductCard(item, i, false))}
                    </div>
                  </div>
                )
              })
            )}

            {/* Botón de control de expansión inferior */}
            <div className={styles.verMasBtnWrap}>
              <button 
                onClick={() => setInlineExpanded(!inlineExpanded)} 
                className={styles.verMasBtn}
              >
                {inlineExpanded ? (
                  <>Ver menos <ChevronUp size={14} /></>
                ) : (
                  <>Explorar por categorías <ChevronDown size={14} /></>
                )}
              </button>
            </div>
          </>
        )}
      </section>

      {isModalOpen && (
        <MerchandisingModal 
          tituloAnime={tituloAnime} 
          productos={productos} 
          onClose={() => setIsModalOpen(false)} 
        />
      )}
    </>
  )
}
