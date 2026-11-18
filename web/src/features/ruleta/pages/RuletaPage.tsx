import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Library, Dices, Film, ChevronDown, ChevronUp } from 'lucide-react'
import { Layout } from '../../../components/shared/Layout'
import { useAuth } from '../../../hooks/useAuth'
import { useBiblioteca } from '../../../hooks/useBiblioteca'
import { ruletaApi } from '../api'
import { tipoAnimeLabel } from '../../../lib/animeLabels'
import styles from './RuletaPage.module.css'

type ModoFiltro = 'todos' | 'lista' | 'genero'

const GENEROS = [
  { key: 'Action', label: 'Acción' },
  { key: 'Romance', label: 'Romance' },
  { key: 'Comedy', label: 'Comedia' },
  { key: 'Drama', label: 'Drama' },
  { key: 'Fantasy', label: 'Fantasía' },
  { key: 'Horror', label: 'Terror' },
  { key: 'Mystery', label: 'Misterio' },
  { key: 'Sci-Fi', label: 'Sci-Fi' },
  { key: 'Sports', label: 'Deportes' },
  { key: 'Slice of Life', label: 'Vida Cotidiana' },
]

export const RuletaPage: React.FC = () => {
  const { usuario } = useAuth()
  const { lista, columnas, cargando } = useBiblioteca(usuario?.id ?? null)

  const [modo, setModo] = useState<ModoFiltro>('todos')
  const [listaSeleccionada, setListaSeleccionada] = useState<string>('')
  const [generoSeleccionado, setGeneroSeleccionado] = useState<string>('Action')
  const [generoAbierto, setGeneroAbierto] = useState(false)

  const [girando, setGirando] = useState(false)
  const [resultado, setResultado] = useState<{ animeId: string, anime?: { titulo?: string, imagenUrl?: string, tipo?: string, anio?: number, generos?: string[] } } | null>(null)
  const [itemsCarrusel, setItemsCarrusel] = useState<{ animeId: string, anime?: { titulo?: string, imagenUrl?: string, tipo?: string, anio?: number, generos?: string[] } }[]>([])
  const [offset, setOffset] = useState(0)

  // Pool de animes populares (API propia) para el modo "todos"
  const { data: animesPopulares = [], isLoading: cargandoPopulares } = useQuery({
    queryKey: ['ruleta-populares', generoAbierto ? generoSeleccionado : 'all'],
    queryFn: async () => {
      const randomStart = Math.ceil(Math.random() * 20) + 1
      const paginas = [1, 2, 3, 4, randomStart, randomStart + 1]
      const params: Record<string, unknown> = { perPage: 21 }
      if (generoAbierto && generoSeleccionado) {
        params.genero = generoSeleccionado
      }

      const resultados = await Promise.all(
        paginas.map(p => ruletaApi.populares({ ...params, page: p }).catch(() => ({ data: [] })))
      )

      const todos = resultados.flatMap(r => r.data).map((a: { externalId: string, titulo: string, imagenUrl: string, tipo?: string, anio?: number, generos?: string[] }) => ({
        animeId: a.externalId,
        anime: { titulo: a.titulo, imagenUrl: a.imagenUrl, tipo: a.tipo, anio: a.anio, generos: a.generos }
      }))

      // Eliminar duplicados y mezclar aleatoriamente
      return todos
        .filter((a, i, arr) => arr.findIndex(b => b.animeId === a.animeId) === i)
        .sort(() => Math.random() - 0.5)
    },
    enabled: modo === 'todos',
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000 // Cache for 5 minutes to avoid excessive random re-fetches
  })

  // Calcular los animes según el filtro activo
  const animesDisponibles = React.useMemo(() => {
    let base = modo === 'todos' ? animesPopulares : lista
    if (modo === 'lista' && listaSeleccionada) {
      base = lista.filter((e: { estados?: string[] }) => e.estados?.includes(listaSeleccionada))
    }
    
    if (generoAbierto && generoSeleccionado) {
      if (modo === 'todos') {
        // En "todos", la API ya los devolvió filtrados
        return base
      } else {
        // En "lista", filtramos localmente (el backend guardó los géneros en español)
        const generoObj = GENEROS.find(g => g.key === generoSeleccionado)
        const generoLabel = generoObj ? generoObj.label.toLowerCase() : generoSeleccionado.toLowerCase()
        return base.filter((e: { anime?: { generos?: string[] } }) =>
          e.anime?.generos?.some((g: string) => {
            const gLower = g.toLowerCase()
            return gLower.includes(generoLabel) || gLower.includes(generoSeleccionado.toLowerCase())
          })
        )
      }
    }
    
    return base
  }, [lista, animesPopulares, modo, listaSeleccionada, generoAbierto, generoSeleccionado])

  // Auto-seleccionar la primera lista cuando cargan las columnas
  React.useEffect(() => {
    if (columnas.length > 0 && !listaSeleccionada) {
      setListaSeleccionada(columnas[0].nombre)
    }
  }, [columnas, listaSeleccionada])

  // Actualizar preview cuando cargan los datos por primera vez (ej. animesDisponibles se llena)
  React.useEffect(() => {
    if (!girando && !resultado && animesDisponibles.length > 0) {
      setItemsCarrusel(animesDisponibles.slice(0, 5))
      setOffset(0)
    }
  }, [animesDisponibles, girando, resultado])

  // Resetear la ruleta solo cuando el usuario cambia algún filtro.
  // No debe depender de `girando`: al terminar el giro (girando → false) borraba el resultado
  // y la ruleta volvía al inicio justo cuando iba a caer. El preview lo repone el efecto de arriba.
  const girandoRef = React.useRef(girando)
  girandoRef.current = girando
  React.useEffect(() => {
    if (girandoRef.current) return
    setResultado(null)
    setOffset(0)
  }, [modo, listaSeleccionada, generoSeleccionado, generoAbierto])

  const prepararRuleta = () => {
    if (animesDisponibles.length === 0) return

    const randomIndex = Math.floor(Math.random() * animesDisponibles.length)
    const ganador = animesDisponibles[randomIndex]

    const totalItemsVisuales = 65
    const posGanador = 60
    const carrusel: { animeId: string, anime?: { titulo?: string, imagenUrl?: string, tipo?: string, anio?: number, generos?: string[] } }[] = []

    let lastItem: string | null = null
    for (let i = 0; i < totalItemsVisuales; i++) {
      if (i === posGanador) {
        carrusel.push(ganador)
        lastItem = ganador.animeId
      } else {
        let randomItem = animesDisponibles[Math.floor(Math.random() * animesDisponibles.length)]
        if (animesDisponibles.length > 1) {
          while (
            randomItem.animeId === lastItem ||
            (i === posGanador - 1 && randomItem.animeId === ganador.animeId)
          ) {
            randomItem = animesDisponibles[Math.floor(Math.random() * animesDisponibles.length)]
          }
        }
        carrusel.push(randomItem)
        lastItem = randomItem.animeId
      }
    }

    setResultado(null)
    setGirando(true) // Usamos esto temporalmente para deshabilitar el botón

    // 1. Asignar el carrusel al DOM para que empiece a montarse
    setItemsCarrusel(carrusel)
    setOffset(0)

    // 2. Precargar las imágenes en segundo plano antes de animar
    const urlsUnicas = Array.from(new Set(carrusel.map(item => item.anime?.imagenUrl))).filter(Boolean) as string[]
    
    const precargarImagenes = Promise.all(
      urlsUnicas.map(url => {
        return new Promise((resolve) => {
          const img = new Image()
          img.src = url
          img.onload = resolve
          img.onerror = resolve // Resolvemos igual si falla para no bloquear
        })
      })
    )

    // Damos un tiempo máximo de 1.5s para no hacer esperar demasiado al usuario en conexiones lentas
    const timeoutPromise = new Promise(resolve => setTimeout(resolve, 1500))

    Promise.race([precargarImagenes, timeoutPromise]).then(() => {
      // 3. Iniciar la animación
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(() => {
            const distancia = -(posGanador * 136)
            setOffset(distancia)
            setTimeout(() => {
              setGirando(false)
              setResultado(ganador)
            }, 3200)
          }, 50)
        })
      })
    })
  }

  return (
    <Layout>
      <div className={styles.pageContainer}>
        {/* Ruleta - izquierda */}
        <div className={styles.ruletaColumn}>
          <h1 className={styles.title}>¿No sabes qué ver?</h1>
          <p className={styles.subtitle}>Deja que la suerte decida por ti.</p>

          {modo === 'lista' && (
            <select
              className={styles.filterSelect}
              value={listaSeleccionada}
              onChange={e => setListaSeleccionada(e.target.value)}
              disabled={girando || cargando}
            >
              {columnas.map((col: { id: string, nombre: string }) => {
                const count = lista.filter((e: { estados?: string[] }) => e.estados?.includes(col.nombre)).length
                return (
                  <option key={col.id} value={col.nombre}>
                    {col.nombre} ({count})
                  </option>
                )
              })}
            </select>
          )}

          {animesDisponibles.length === 0 && !cargando && (
            <p className={styles.emptyHint}>No hay animes con este filtro.</p>
          )}

          <div className={styles.rouletteWindow}>
            <div className={styles.pointer} />
            {(cargando || (modo === 'todos' && cargandoPopulares)) ? (
              <div className={styles.emptyState}><p>Cargando...</p></div>
            ) : animesDisponibles.length === 0 ? (
              <div className={styles.emptyState}><p>Sin animes disponibles.</p></div>
            ) : (
              <div
                className={`${styles.itemsContainer} ${girando ? styles.spinning : ''}`}
                style={{ transform: `translate3d(0, ${offset}px, 0)` }}
              >
                {itemsCarrusel.length > 0 ? (
                  itemsCarrusel.map((entrada, idx) => (
                    <div
                      key={`${entrada.animeId}-${idx}`}
                      className={`${styles.rouletteItem} ${resultado && idx === 60 ? styles.active : ''}`}
                    >
                      <img src={entrada.anime?.imagenUrl} alt="Portada" className={styles.itemImage} />
                      <div className={styles.itemInfo}>
                        <span className={styles.itemTitle}>{entrada.anime?.titulo}</span>
                        <span className={styles.itemType}>{entrada.anime?.tipo ? tipoAnimeLabel(entrada.anime.tipo) : 'Anime'} • {entrada.anime?.anio}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className={styles.emptyState} style={{ opacity: 0.5, paddingTop: '100px' }}>
                    <p>Presiona Girar para comenzar</p>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            className={styles.spinBtn}
            onClick={prepararRuleta}
            disabled={girando || animesDisponibles.length === 0 || cargando}
          >
            {girando ? 'La suerte está echada...' : resultado ? 'Volver a Tirar' : 'Girar Ruleta'}
          </button>
        </div>

        {/* Panel de filtros - derecha */}
        <div className={styles.filtrosPanel}>
          <h2 className={styles.filtrosTitle}>Filtrar por</h2>

          {/* Todos */}
          <button
            className={`${styles.modoBtn} ${modo === 'todos' ? styles.modoBtnActive : ''}`}
            onClick={() => { setModo('todos'); setGeneroAbierto(false); }}
          >
            <Dices size={22} className={styles.modoBtnIcon} />
            <div>
              <span className={styles.modoBtnLabel}>Todos</span>
              <span className={styles.modoBtnSub}>Completamente al azar</span>
            </div>
          </button>

          {/* Por Lista */}
          <button
            className={`${styles.modoBtn} ${modo === 'lista' ? styles.modoBtnActive : ''}`}
            onClick={() => { setModo('lista'); setGeneroAbierto(false); if (!listaSeleccionada && columnas[0]) setListaSeleccionada(columnas[0].nombre) }}
          >
            <Library size={22} className={styles.modoBtnIcon} />
            <div>
              <span className={styles.modoBtnLabel}>Por Lista</span>
              <span className={styles.modoBtnSub}>De una de tus listas</span>
            </div>
          </button>

          {/* Por Género - toggle accordion */}
          <button
            className={`${styles.modoBtn} ${generoAbierto ? styles.modoBtnActive : ''}`}
            onClick={() => setGeneroAbierto(v => !v)}
          >
            <Film size={22} className={styles.modoBtnIcon} />
            <div style={{ flex: 1 }}>
              <span className={styles.modoBtnLabel}>Por Género</span>
              <span className={styles.modoBtnSub}>Filtra por tipo de anime</span>
            </div>
            {generoAbierto ? <ChevronUp size={16} className={styles.modoBtnIcon} /> : <ChevronDown size={16} className={styles.modoBtnIcon} />}
          </button>

          {generoAbierto && (
            <div className={styles.subOptions}>
              {GENEROS.map(g => (
                <button
                  key={g.key}
                  className={`${styles.subBtn} ${generoSeleccionado === g.key ? styles.subBtnActive : ''}`}
                  onClick={() => setGeneroSeleccionado(g.key)}
                >
                  {g.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
