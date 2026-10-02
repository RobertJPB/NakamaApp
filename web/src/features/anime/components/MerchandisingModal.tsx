import React, { useState, useEffect } from 'react'
import { X, Search, Book, Box, Shirt, Image as ImageIcon, ShoppingBag, ExternalLink } from 'lucide-react'
import { MerchandisingItem } from './MerchandisingSection'
import styles from './MerchandisingModal.module.css'

interface MerchandisingModalProps {
  tituloAnime: string
  productos: MerchandisingItem[]
  onClose: () => void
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

export const MerchandisingModal: React.FC<MerchandisingModalProps> = ({
  tituloAnime,
  productos,
  onClose
}) => {
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = 'auto'
    }
  }, [])

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose()
  }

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
    <div role="button" tabIndex={0} className={styles.overlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={handleBackdropClick}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <h2>Tienda de {tituloAnime}</h2>
            <button className={styles.closeBtn} onClick={onClose} title="Cerrar (Esc)">
              <X size={20} />
            </button>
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
          {categorias.length === 0 ? (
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
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
