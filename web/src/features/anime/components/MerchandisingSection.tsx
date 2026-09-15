import React, { useState, useEffect } from 'react'
import styles from './MerchandisingSection.module.css'
import { ShoppingBag, ExternalLink, Loader2 } from 'lucide-react'

export interface MerchandisingItem {
  titulo: string
  descripcion?: string
  precio?: string
  imagen?: string
  url: string
  tienda?: string
  tipoCss?: string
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
        const res = await fetch(`${baseUrl}/api/merchandising/search?q=${encodeURIComponent(tituloAnime)}&img=${encodeURIComponent(imagenAnime || '')}&limit=8`)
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

  if (error && productos.length === 0) {
    return null; // Si hay error y no hay fallback, no mostramos la sección
  }

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h3 className={styles.sectionTitle}>MERCHANDISING</h3>
      </div>

      <div className={styles.slider}>
        {cargando && productos.length === 0 ? (
          <div className={styles.loadingState}>
            <Loader2 className={styles.spinner} size={24} />
            <span>Buscando productos reales en múltiples tiendas...</span>
          </div>
        ) : (
          productos.map((item, i) => {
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
          })
        )}
      </div>
    </section>
  )
}
