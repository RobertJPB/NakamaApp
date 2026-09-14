import React from 'react'
import styles from './MerchandisingSection.module.css'
import { ShoppingBag, ExternalLink } from 'lucide-react'

interface MerchandisingItem {
  titulo: string
  descripcion?: string
  precio?: string
  imagen?: string
  url: string
  tienda?: string
}

interface MerchandisingSectionProps {
  tituloAnime: string
  tags?: string[]
  items?: MerchandisingItem[]
}

// Links de afiliado de Amazon por defecto basados en el título
function getDefaultItems(titulo: string): MerchandisingItem[] {
  const q = encodeURIComponent(titulo)
  
  return [
    {
      titulo: `Figura Coleccionable - ${titulo}`,
      precio: 'Ver en tienda',
      url: `https://www.amazon.com/s?k=${q}+figura&tag=nakama-21`,
      tienda: 'Amazon',
      imagen: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=400&q=80',
    },
    {
      titulo: `Manga Oficial - Tomo 1`,
      precio: 'Ver en tienda',
      url: `https://www.amazon.com/s?k=${q}+manga&tag=nakama-21`,
      tienda: 'Amazon',
      imagen: 'https://images.unsplash.com/photo-1612487528505-d2338264c821?w=400&q=80',
    },
    {
      titulo: `Ropa y Accesorios Oficiales`,
      precio: 'Ver en tienda',
      url: `https://www.amazon.com/s?k=${q}+merch&tag=nakama-21`,
      tienda: 'Amazon',
      imagen: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400&q=80',
    },
    {
      titulo: `Póster HD Original`,
      precio: 'Ver en tienda',
      url: `https://www.amazon.com/s?k=${q}+poster&tag=nakama-21`,
      tienda: 'Amazon',
      imagen: 'https://images.unsplash.com/photo-1581022295087-35e593704911?w=400&q=80',
    },
    {
      titulo: `Artbook & Ilustraciones`,
      precio: 'Ver en tienda',
      url: `https://www.amazon.com/s?k=${q}+artbook&tag=nakama-21`,
      tienda: 'Amazon',
      imagen: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&q=80',
    },
    {
      titulo: `Llavero de Colección`,
      precio: 'Ver en tienda',
      url: `https://www.amazon.com/s?k=${q}+llavero&tag=nakama-21`,
      tienda: 'Amazon',
      imagen: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?w=400&q=80',
    },
    {
      titulo: `Taza Temática`,
      precio: 'Ver en tienda',
      url: `https://www.amazon.com/s?k=${q}+taza&tag=nakama-21`,
      tienda: 'Amazon',
      imagen: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&q=80',
    },
    {
      titulo: `Banda Sonora (OST)`,
      precio: 'Ver en tienda',
      url: `https://www.amazon.com/s?k=${q}+ost+cd&tag=nakama-21`,
      tienda: 'Amazon',
      imagen: 'https://images.unsplash.com/photo-1619983081563-430f63602796?w=400&q=80',
    },
  ]
}

const TIENDA_COLORS: Record<string, string> = {
  amazon: '#ff9900',
  'amazon.co.jp': '#ff9900',
  default: 'var(--color-acento)',
}

export const MerchandisingSection: React.FC<MerchandisingSectionProps> = ({
  tituloAnime,
  tags,
  items,
}) => {
  const productos = items && items.length > 0 ? items : getDefaultItems(tituloAnime)

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h3 className={styles.sectionTitle}>MERCHANDISING</h3>
      </div>

      <div className={styles.slider}>
        {productos.map((item, i) => {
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
              <div className={styles.productImage}>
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
    </section>
  )
}
