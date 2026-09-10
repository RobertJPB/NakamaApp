import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { Layout }    from '../../../components/shared/Layout'
import { AnimeCard } from '../../../components/ui/AnimeCard'
import { api, getCached } from '../../../lib/axios'
import { useBusqueda } from '../../../hooks/useAnime'
import { useAuth } from '../../../hooks/useAuth'
import useEmblaCarousel from 'embla-carousel-react'
import styles        from './DescubrirPage.module.css'

const GENEROS = [
  { value: 'Action', label: 'Acción' }, { value: 'Adventure', label: 'Aventura' }, { value: 'Comedy', label: 'Comedia' },
  { value: 'Drama', label: 'Drama' }, { value: 'Fantasy', label: 'Fantasía' }, { value: 'Horror', label: 'Terror' },
  { value: 'Mystery', label: 'Misterio' }, { value: 'Romance', label: 'Romance' }, { value: 'Sci-Fi', label: 'Ciencia Ficción' },
  { value: 'Slice of Life', label: 'Recuentos de la vida' }, { value: 'Sports', label: 'Deportes' }, { value: 'Supernatural', label: 'Sobrenatural' },
  { value: 'Thriller', label: 'Suspenso' }, { value: 'Mecha', label: 'Mecha' }
]
const TIPOS   = [
  { valor: 'TV', label: 'Anime' },
  { valor: 'MOVIE', label: 'Película' },
  { valor: 'OVA', label: 'OVA' },
  { valor: 'ONA', label: 'ONA' },
  { valor: 'SPECIAL', label: 'Especial' },
]
const TEMPORADAS = [
  { valor: 'WINTER', label: 'Invierno' },
  { valor: 'SPRING', label: 'Primavera' },
  { valor: 'SUMMER', label: 'Verano' },
  { valor: 'FALL', label: 'Otoño' },
]
const DEMOGRAFIAS = [
  { valor: 'Shounen', label: 'Shōnen' },
  { valor: 'Shoujo', label: 'Shōjo' },
  { valor: 'Seinen', label: 'Seinen' },
  { valor: 'Josei', label: 'Josei' },
  { valor: 'Kids', label: 'Infantil' },
]

const Categoria = ({ titulo, animes, layout = 'grid', onVerMas }: { titulo: string, animes: any[], layout?: 'grid' | 'slider', onVerMas?: () => void }) => {
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const navigate = useNavigate();

  const isMobile = windowWidth < 768;

  let limite = animes.length;

  if (!isMobile) {
    let columnas = 3;
    if (windowWidth >= 1600) columnas = 7;
    else if (windowWidth >= 1280) columnas = 6;
    else if (windowWidth >= 1024) columnas = 5;
    else if (windowWidth >= 768) columnas = 4;

    const maxFilasCompletas = Math.floor(animes.length / columnas);
    const filasAMostrar = Math.min(2, Math.max(1, maxFilasCompletas));
    limite = filasAMostrar * columnas;
  }

  const [emblaRef] = useEmblaCarousel({ loop: true, dragFree: true, active: isMobile });

  const containerClass = styles['layout' + layout];
  
  if (!Array.isArray(animes) || animes.length === 0) return null;

  // En móvil, truncamos a un múltiplo de 3 para simular el grid horizontal sin dejar huecos vacíos
  let mobileColumns = [];
  if (isMobile) {
    const validLength = Math.floor(animes.length / 3) * 3;
    const validAnimes = animes.slice(0, validLength);
    
    for (let i = 0; i < validAnimes.length; i += 3) {
      mobileColumns.push(validAnimes.slice(i, i + 3));
    }
  }

  const renderCard = (anime: any, i: number) => (
    <div 
      key={`${anime.id ?? anime.externalId}-${i}`} 
      className={styles.categoriaItem}
      onClick={() => navigate(`/anime/${anime.externalId}`, { state: { initialAnime: anime } })}
    >
      <div className={styles.categoriaPoster}>
        <img src={anime.imagenUrl} alt={anime.titulo} loading="lazy" />
        <div className={styles.categoriaOverlay}>
          <h4 className={styles.categoriaAnimeTitulo}>{anime.titulo}</h4>
          <div className={styles.categoriaMeta}>
            {anime.calificacionPromedio && <span className={styles.catRating}>★ {Number(anime.calificacionPromedio).toFixed(1)}</span>}
            {anime.anio && <span>{anime.anio}</span>}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={styles.categoriaContenedor}>
      <div className={styles.categoriaHeader}>
        <h3 className={styles.categoriaTitulo}>{titulo}</h3>
        {onVerMas && <button className={styles.verMasBtn} onClick={onVerMas}>Ver más</button>}
      </div>
      
      {isMobile ? (
        <div className={styles.sliderWrapper}>
          <div className={styles.embla} ref={emblaRef}>
            <div className={styles.emblaContainer}>
              {mobileColumns.map((col, colIndex) => (
                <div key={colIndex} className={styles.emblaSlide}>
                  {col.map((anime, i) => renderCard(anime, i))}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.sliderWrapper}>
          <div className={`${styles.categoriaContenido} ${containerClass}`}>
            {animes.slice(0, limite).map((anime, i) => renderCard(anime, i))}
          </div>
        </div>
      )}
    </div>
  )
}

export const DescubrirPage: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(location.search)
  const initialQuery = params.get('q') ?? ''
  const initialGenero = params.get('genero') ?? ''

  const { usuario } = useAuth()

  const [searchParams, setSearchParams] = useSearchParams()

  const query = searchParams.get('q') ?? ''
  const genero = searchParams.get('genero') ?? ''
  const tipo = searchParams.get('tipo') ?? ''
  const temporada = searchParams.get('temporada') ?? ''
  const demografia = searchParams.get('demografia') ?? ''
  const anio = searchParams.get('anio') ?? ''
  const page = parseInt(searchParams.get('page') ?? '1', 10)
  const verTodos = searchParams.get('verTodos') === 'true'

  const updateParam = (key: string, value: string | null) => {
    if (value) searchParams.set(key, value)
    else searchParams.delete(key)
    setSearchParams(searchParams)
  }

  const setQuery = (v: string) => updateParam('q', v)
  const setGenero = (v: string) => updateParam('genero', v)
  const setTipo = (v: string) => updateParam('tipo', v)
  const setTemporada = (v: string) => updateParam('temporada', v)
  const setDemografia = (v: string) => updateParam('demografia', v)
  const setAnio = (v: string) => updateParam('anio', v)
  const setPage = (v: number) => updateParam('page', v.toString())
  const setVerTodos = (v: boolean) => updateParam('verTodos', v ? 'true' : null)
  const [animes,   setAnimes]   = useState<any[]>([])
  const [cargando, setCargando] = useState(false)
  const [cargandoCategorias, setCargandoCategorias] = useState(false)

  const [populares,    setPopulares]    = useState<any[]>(() => getCached('/api/animes/populares') ?? [])
  const [enEmision,    setEnEmision]    = useState<any[]>(() => getCached('/api/animes/emision') ?? [])
  const [recomendados, setRecomendados] = useState<any[]>(() => getCached(usuario ? `/api/recomendaciones/usuario/${usuario.id}` : '/api/animes/populares?page=2') ?? [])
  const [clasicos,     setClasicos]     = useState<any[]>(() => getCached('/api/animes/populares?anio=1998') ?? [])
  const [romance,      setRomance]      = useState<any[]>(() => getCached('/api/animes/populares?genero=Romance') ?? [])
  const [accion,       setAccion]       = useState<any[]>(() => getCached('/api/animes/populares?genero=Action') ?? [])
  const [comedia,      setComedia]      = useState<any[]>(() => getCached('/api/animes/populares?genero=Comedy') ?? [])
  const [terror,       setTerror]       = useState<any[]>(() => getCached('/api/animes/populares?genero=Horror') ?? [])
  const [scifi,        setScifi]        = useState<any[]>(() => getCached('/api/animes/populares?genero=Sci-Fi') ?? [])
  const [fantasia,     setFantasia]     = useState<any[]>(() => getCached('/api/animes/populares?genero=Fantasy') ?? [])
  const [deportes,     setDeportes]     = useState<any[]>(() => getCached('/api/animes/populares?genero=Sports') ?? [])
  const [misterio,     setMisterio]     = useState<any[]>(() => getCached('/api/animes/populares?genero=Mystery') ?? [])
  const [mecha,        setMecha]        = useState<any[]>(() => getCached('/api/animes/populares?genero=Mecha') ?? [])



  const { resultados, cargando: buscando } = useBusqueda(query)

  // Cargar categorías principales si no hay búsqueda activa
  useEffect(() => {
    if (query.trim() || genero || tipo || temporada || demografia || verTodos) return;

    // Each category fetches and renders independently as soon as it arrives
    const fetchAndSet = (url: string, setter: (d: any[]) => void) => {
      // Show cached data immediately
      const cached = getCached(url)
      if (cached && cached.length > 0) setter(cached)

      api.get(url)
        .then(res => {
          const data = Array.isArray(res.data) ? res.data : (res.data.animes ?? [])
          if (data.length > 0) setter(data)
        })
        .catch(() => {})
    }

    fetchAndSet('/api/animes/populares',              setPopulares)
    fetchAndSet('/api/animes/emision',                setEnEmision)
    fetchAndSet(usuario ? `/api/recomendaciones/usuario/${usuario.id}` : '/api/animes/populares?page=2',       setRecomendados)
    fetchAndSet('/api/animes/populares?anio=1998',    setClasicos)
    fetchAndSet('/api/animes/populares?genero=Romance', setRomance)
    fetchAndSet('/api/animes/populares?genero=Action',  setAccion)
    fetchAndSet('/api/animes/populares?genero=Comedy',  setComedia)
    fetchAndSet('/api/animes/populares?genero=Horror',  setTerror)
    fetchAndSet('/api/animes/populares?genero=Sci-Fi',  setScifi)
    fetchAndSet('/api/animes/populares?genero=Fantasy', setFantasia)
    fetchAndSet('/api/animes/populares?genero=Sports',  setDeportes)
    fetchAndSet('/api/animes/populares?genero=Mystery', setMisterio)
    fetchAndSet('/api/animes/populares?genero=Mecha',   setMecha)

    setCargandoCategorias(false)
  }, [query, genero, tipo, temporada, demografia, verTodos])

  // Aplicar filtros locales
  useEffect(() => {
    if (!genero && !tipo && !temporada && !demografia && !anio && !verTodos) return
    setCargando(true)
    const params = new URLSearchParams()
    if (genero)    params.set('genero',    genero)
    if (tipo)      params.set('tipo',      tipo)
    if (temporada) params.set('temporada', temporada)
    if (demografia) params.set('demografia', demografia)
    if (anio)       params.set('anio',       anio)
    params.set('page', page.toString())
    params.set('perPage', '60')
    
    // Usamos populares para que aplique los filtros de género/tipo/temporada/demografía en Kitsu
    api.get(`/api/animes/populares?${params.toString()}`)
      .then(({ data }) => setAnimes(Array.isArray(data) ? data : data.animes ?? []))
      .finally(() => setCargando(false))
  }, [genero, tipo, temporada, demografia, anio, page, verTodos])

  const [mostrarFiltros, setMostrarFiltros] = useState(false)

  const handleSetGenero = (v: string) => { setGenero(v); setPage(1); setVerTodos(false); }
  const handleSetTipo = (v: string) => { setTipo(v); setPage(1); setVerTodos(false); }
  const handleSetTemporada = (v: string) => { setTemporada(v); setPage(1); setVerTodos(false); }
  const handleSetDemografia = (v: string) => { setDemografia(v); setPage(1); setVerTodos(false); }
  const handleSetAnio = (v: string) => { setAnio(v); setPage(1); setVerTodos(false); }

  const limpiarFiltros = () => { setGenero(''); setTipo(''); setTemporada(''); setDemografia(''); setAnio(''); setPage(1); setVerTodos(false); setQuery(''); }
  const hayFiltros = genero || tipo || temporada || demografia || anio || verTodos
  const mostrar = query.trim() ? resultados : animes

  return (
    <Layout>
      <div className={styles.wrap}>

        {/* Buscador grande y filtros desplegados */}
        <div className={styles.heroFiltros}>
          <div className={styles.searchWrapGrande}>
            <Search className={styles.searchIcon} size={20} />
            <input 
              className={styles.searchGrande}
              type="text" 
              placeholder="¿Qué tipo de anime quieres buscar?" 
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            {query && (
              <button className={styles.limpiarSearch} onClick={() => setQuery('')}>
                <X size={18} />
              </button>
            )}
            <button 
              className={`${styles.toggleFiltrosBtn} ${mostrarFiltros || hayFiltros ? styles.toggleActivo : ''}`}
              onClick={() => setMostrarFiltros(!mostrarFiltros)}
            >
              Filtros
            </button>
          </div>
          
          {mostrarFiltros && (
            <div className={styles.filtrosDesplegados}>
              <div className={styles.filtroGrupoH}>
                <span className={styles.filtroLabel}>Género:</span>
                <div className={styles.filtroOpcionesH}>
                  <button className={`${styles.chipH} ${!genero ? styles.chipActivo : ''}`} onClick={() => handleSetGenero('')}>Todos</button>
                  {GENEROS.map(g => (
                    <button key={g.value} className={`${styles.chipH} ${genero === g.value ? styles.chipActivo : ''}`} onClick={() => handleSetGenero(g.value)}>{g.label}</button>
                  ))}
                </div>
              </div>
              <div className={styles.filtroGrupoH}>
                <span className={styles.filtroLabel}>Formato:</span>
                <div className={styles.filtroOpcionesH}>
                  <button className={`${styles.chipH} ${!tipo ? styles.chipActivo : ''}`} onClick={() => handleSetTipo('')}>Todos</button>
                  {TIPOS.map(t => (
                    <button key={t.valor} className={`${styles.chipH} ${tipo === t.valor ? styles.chipActivo : ''}`} onClick={() => handleSetTipo(t.valor)}>{t.label}</button>
                  ))}
                </div>
              </div>
              <div className={styles.filtroGrupoH}>
                <span className={styles.filtroLabel}>Temporada:</span>
                <div className={styles.filtroOpcionesH}>
                  <button className={`${styles.chipH} ${!temporada ? styles.chipActivo : ''}`} onClick={() => handleSetTemporada('')}>Todas</button>
                  {TEMPORADAS.map(t => (
                    <button key={t.valor} className={`${styles.chipH} ${temporada === t.valor ? styles.chipActivo : ''}`} onClick={() => handleSetTemporada(t.valor)}>{t.label}</button>
                  ))}
                </div>
              </div>
              <div className={styles.filtroGrupoH}>
                <span className={styles.filtroLabel}>Demografía:</span>
                <div className={styles.filtroOpcionesH}>
                  <button className={`${styles.chipH} ${!demografia ? styles.chipActivo : ''}`} onClick={() => handleSetDemografia('')}>Todas</button>
                  {DEMOGRAFIAS.map(d => (
                    <button key={d.valor} className={`${styles.chipH} ${demografia === d.valor ? styles.chipActivo : ''}`} onClick={() => handleSetDemografia(d.valor)}>{d.label}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={styles.layout}>
          {/* Grid de resultados o Categorías */}
          <div className={styles.resultados}>
            {hayFiltros || query ? (
              <>
                <div className={styles.resultadosHeader}>
                  <h2 className={styles.resultadosTitulo}>
                    {query.trim() 
                      ? 'Resultados de búsqueda' 
                      : (anio === '1998' 
                          ? 'Animes Clásicos' 
                          : (genero 
                              ? `Animes de ${GENEROS.find(g => g.value === genero)?.label || genero}` 
                              : 'Todos los Animes'))}
                  </h2>
                  {query.trim() && (
                    <p className={styles.contador}>
                      {`${resultados.length} resultado${resultados.length !== 1 ? 's' : ''} para "${query}"`}
                    </p>
                  )}
                </div>

                {cargando || buscando ? (
                  <div className={styles.grid}>
                    {Array.from({ length: 20 }).map((_, i) => (
                      <div key={i} className={styles.skeleton} />
                    ))}
                  </div>
                ) : mostrar.length === 0 ? (
                  <div className={styles.vacio}>
                    <p>No se encontraron animes</p>
                    {hayFiltros && <button className={styles.limpiar} onClick={limpiarFiltros}>Volver al inicio</button>}
                  </div>
                ) : (
                  <>
                    <div className={styles.grid}>
                      {mostrar.map((anime: any) => (
                        <AnimeCard
                          key={anime.externalId ?? anime.id}
                          externalId={anime.externalId}
                          titulo={anime.titulo}
                          imagenUrl={anime.imagenUrl}
                          tipo={anime.tipo}
                          anio={anime.anio}
                          calificacion={Number(anime.calificacionPromedio)}
                          onClick={() => navigate(`/anime/${anime.externalId}`, { state: { initialAnime: anime } })}
                        />
                      ))}
                    </div>
                    {hayFiltros && !query.trim() && (
                      <div className={styles.paginacion}>
                        <button 
                          className={styles.pageBtn} 
                          disabled={page === 1} 
                          onClick={() => setPage(p => Math.max(1, p - 1))}
                        >
                          Anterior
                        </button>
                        <span className={styles.pageText}>Página {page}</span>
                        <button 
                          className={styles.pageBtn} 
                          disabled={mostrar.length < 40}
                          onClick={() => setPage(p => p + 1)}
                        >
                          Siguiente
                        </button>
                      </div>
                    )}
                    {hayFiltros && <button className={styles.limpiarBtnCentral} onClick={limpiarFiltros}>Volver a Descubrir</button>}
                  </>
                )}
              </>
            ) : (
              // Vista de Categorías (Netflix style)
              <div className={styles.categoriasWrap}>
                <Categoria layout="grid" titulo="En Emisión (Temporada Actual)" animes={enEmision} />
                <Categoria layout="grid" titulo="Recomendado para ti"   animes={recomendados} onVerMas={() => handleSetGenero('Action')} />
                <Categoria layout="grid" titulo="Animes Populares"    animes={populares} onVerMas={() => { setVerTodos(true); setPage(1); }} />
                <Categoria layout="grid" titulo="Acción"                animes={accion}    onVerMas={() => handleSetGenero('Action')} />
                <Categoria layout="grid" titulo="Comedia"               animes={comedia}   onVerMas={() => handleSetGenero('Comedy')} />
                <Categoria layout="grid" titulo="Fantasía"              animes={fantasia}  onVerMas={() => handleSetGenero('Fantasy')} />
                <Categoria layout="grid" titulo="Romance"               animes={romance}   onVerMas={() => handleSetGenero('Romance')} />
                <Categoria layout="grid" titulo="Ciencia Ficción"       animes={scifi}     onVerMas={() => handleSetGenero('Sci-Fi')} />
                <Categoria layout="grid" titulo="Animes Clásicos"       animes={clasicos}  onVerMas={() => handleSetAnio('1998')} />
                <Categoria layout="grid" titulo="Deportes"              animes={deportes}  onVerMas={() => handleSetGenero('Sports')} />
                <Categoria layout="grid" titulo="Misterio"              animes={misterio}  onVerMas={() => handleSetGenero('Mystery')} />
                <Categoria layout="grid" titulo="Terror"                animes={terror}    onVerMas={() => handleSetGenero('Horror')} />
                <Categoria layout="grid" titulo="Mecha"                 animes={mecha}     onVerMas={() => handleSetGenero('Mecha')} />
                {cargandoCategorias && (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-texto-muted)', fontSize: 'var(--text-sm)' }}>
                    Cargando más categorías...
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
