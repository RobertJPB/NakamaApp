import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './MerchandisingSection.module.css'
import { ShoppingBag, ExternalLink, Loader2, Book, Box, Shirt, Image as ImageIcon, ChevronDown, ChevronUp, Store, TrendingUp, Music } from 'lucide-react'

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
  animeId: string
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
  bbts: '#1a73e8',
  default: 'var(--color-acento)',
}

/** Limpia emojis de banderas y espacios extra del título */
const cleanTitle = (t: string) => t.replace(/\s*[\u{1F1E6}-\u{1F1FF}]{2}/gu, '').trim()

/** Determina si un item es música (Apple Music / iTunes) */
const esMusica = (item: MerchandisingItem) =>
  (item.tienda || '').toLowerCase().includes('apple music') ||
  (item.tienda || '').toLowerCase().includes('itunes') ||
  item.tipoCss === 'itemCD'

export const MerchandisingSection: React.FC<MerchandisingSectionProps> = ({
  animeId,
  tituloAnime,
  imagenAnime,
  tags,
  items,
}) => {
  const navigate = useNavigate()
  const [productos, setProductos] = useState<MerchandisingItem[]>(items || [])
  const [cargando, setCargando] = useState(!items)
  const [error, setError] = useState(false)
  const [inlineExpanded, setInlineExpanded] = useState(false)
  // URLs de imágenes que fallaron al cargar (para mostrar fallback)
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set())

  const markBroken = (url: string) =>
    setBrokenImages(prev => new Set([...prev, url]))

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
        if (data && data.data) setProductos(data.data)
      } catch (err) {
        console.error(err)
        setError(true)
      } finally {
        setCargando(false)
      }
    }

    fetchMerchandising()
  }, [tituloAnime, items, imagenAnime])

  // ── Categorías (música explícitamente separada y excluida de otras) ────────
  const musica = productos.filter(esMusica)
  const mangas = productos.filter(p => !esMusica(p) && (p.categoria === 'mangas' || p.tipoCss === 'itemManga'))
  const figuras = productos.filter(p => !esMusica(p) && (p.categoria === 'figuras' || p.tipoCss === 'itemFigura'))
  const ropa = productos.filter(p => !esMusica(p) && (p.categoria === 'ropa' || p.tipoCss === 'itemCamiseta' || p.tipoCss === 'itemSudadera'))
  const posters = productos.filter(p => !esMusica(p) && (p.categoria === 'posters' || p.tipoCss === 'itemPoster'))

  // Las categorías que se muestran en la vista expandida (máx 6 items c/u — fila simétrica)
  const categorias = [
    { id: 'mangas', titulo: 'Mangas y Novelas Ligeras', icon: <Book size={18} />, items: mangas },
    { id: 'figuras', titulo: 'Figuras y Coleccionables', icon: <Box size={18} />, items: figuras },
    { id: 'ropa', titulo: 'Ropa y Accesorios', icon: <Shirt size={18} />, items: ropa },
    { id: 'posters', titulo: 'Pósters y Arte', icon: <ImageIcon size={18} />, items: posters },
    { id: 'musica', titulo: 'Música y Bandas Sonoras', icon: <Music size={18} />, items: musica },
  ].filter(c => c.items.length > 0)

  // ── "En tendencia": 3 figuras + 1 manga + 1 ropa ─────────────────────────
  // Si falta alguna categoría, se rellena con otros productos
  const tendenciaItems = useMemo(() => {
    const valid = (p: MerchandisingItem) => !p.imagen || !brokenImages.has(p.imagen)
    const validFiguras = figuras.filter(valid)
    const validMangas = mangas.filter(valid)
    const validRopa = ropa.filter(valid)
    const validProductos = productos.filter(valid)

    const seleccion: MerchandisingItem[] = []

    // 1. Hasta 3 figuras
    validFiguras.slice(0, 3).forEach(f => seleccion.push(f))

    // 2. 1 manga
    if (validMangas.length > 0) seleccion.push(validMangas[0])

    // 3. 1 ropa
    if (validRopa.length > 0) seleccion.push(validRopa[0])

    // 4. Relleno con otros productos si faltan para llegar a 5 (preferiblemente no música)
    if (seleccion.length < 5) {
      const usedUrls = new Set(seleccion.map(i => i.url))
      const candidatos = validProductos.filter(p => !usedUrls.has(p.url) && !esMusica(p))
      const faltantes = 5 - seleccion.length
      seleccion.push(...candidatos.slice(0, faltantes))
    }

    // 5. Si la selección sigue completamente vacía (ej. solo hay música), usamos lo que haya
    if (seleccion.length === 0 && validProductos.length > 0) {
      seleccion.push(...validProductos.slice(0, 5))
    }

    // Si aún así no llegamos a llenar, intentamos con CUALQUIER producto disponible sin filtros
    if (seleccion.length === 0 && productos.length > 0) {
       seleccion.push(...productos.slice(0, 5))
    }

    return seleccion.slice(0, 6)
  }, [mangas, figuras, ropa, posters, productos, brokenImages])

  if ((error && productos.length === 0) || (!cargando && productos.length === 0)) {
    return null
  }

  const renderProductCard = (item: MerchandisingItem, i: number, isInSlider = false) => {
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
          <img
            src={item.imagen || 'https://via.placeholder.com/150?text=No+Image'}
            alt={item.titulo}
            onError={() => item.imagen && markBroken(item.imagen)}
          />
          {item.categoria && (
            <span className={styles.catBadge}>{item.categoria}</span>
          )}
        </div>
        <div className={styles.productInfo}>
          <span className={styles.productTitle} title={cleanTitle(item.titulo)}>{cleanTitle(item.titulo)}</span>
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
          <button className={styles.headerRightBtn} onClick={() => navigate(`/anime/${animeId}/tienda`, { state: { initialItems: productos } })}>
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
              /* VISTA COLAPSADA: En tendencia (3 figuras + 1 manga + 1 ropa) */
              <div className={`${styles.categoryGroup} ${styles.tendenciaBlock}`}>
                <h4 className={styles.tendenciaTitle}>
                  <TrendingUp size={16} color="var(--color-acento)" /> En tendencia
                </h4>
                <div className={styles.slider}>
                  {tendenciaItems.map((item, i) => renderProductCard(item, i, true))}
                </div>
              </div>
            ) : (
              /* VISTA EXPANDIDA: Por categorías, 6 items válidos (simétrico en móvil) */
              categorias.map(cat => {
                // Primero filtrar los rotos, luego tomar 6 exactos
                const itemsToShow = cat.items
                  .filter(item => !item.imagen || !brokenImages.has(item.imagen))
                  .slice(0, 6)
                
                if (itemsToShow.length === 0) return null

                return (
                  <div key={cat.id} className={styles.categoryGroup}>
                    <div className={styles.categoryHeader}>
                      {cat.icon}
                      <h4 className={styles.categoryTitle}>{cat.titulo}</h4>
                    </div>
                    <div className={styles.gridSix}>
                      {itemsToShow.map((item, i) => renderProductCard(item, i, false))}
                    </div>
                  </div>
                )
              })
            )}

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
    </>
  )
}

