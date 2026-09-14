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
  const q = encodeURIComponent(titulo + ' anime')
  const qFig = encodeURIComponent(titulo + ' figura coleccionable')
  const qManga = encodeURIComponent(titulo + ' manga')

  return [
    {
      titulo: 'Figuras y Coleccionables',
      descripcion: `Figuras oficiales de ${titulo}`,
      url: `https://www.amazon.com/s?k=${qFig}&tag=nakama-21`,
      tienda: 'Amazon',
    },
    {
      titulo: 'Manga Oficial',
      descripcion: `Tomos del manga de ${titulo}`,
      url: `https://www.amazon.com/s?k=${qManga}&tag=nakama-21`,
      tienda: 'Amazon',
    },
    {
      titulo: 'Ropa y Accesorios',
      descripcion: `Merchandising oficial de ${titulo}`,
      url: `https://www.amazon.com/s?k=${q}+merch&tag=nakama-21`,
      tienda: 'Amazon',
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
        <span className={styles.afiliadoBadge}>Links de afiliado</span>
      </div>

      <div className={styles.grid}>
        {productos.map((item, i) => {
          const tiendaKey = (item.tienda || '').toLowerCase()
          const tiendaColor = TIENDA_COLORS[tiendaKey] || TIENDA_COLORS.default

          return (
            <a
              key={i}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.card}
            >
              <div className={styles.cardIcon}>
                <ShoppingBag size={18} />
              </div>
              <div className={styles.cardInfo}>
                <span className={styles.cardTitle}>{item.titulo}</span>
                {item.descripcion && (
                  <span className={styles.cardDesc}>{item.descripcion}</span>
                )}
                {item.precio && (
                  <span className={styles.cardPrice}>{item.precio}</span>
                )}
              </div>
              <div className={styles.cardRight}>
                {item.tienda && (
                  <span className={styles.tiendaBadge} style={{ color: tiendaColor }}>
                    {item.tienda}
                  </span>
                )}
                <ExternalLink size={13} className={styles.cardExternal} />
              </div>
            </a>
          )
        })}
      </div>

      <p className={styles.disclaimer}>
        Nakama puede recibir una comisión por compras realizadas a través de estos links.
      </p>
    </section>
  )
}
