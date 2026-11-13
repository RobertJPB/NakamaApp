import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { Layout }    from '../../../components/shared/Layout'
import { AnimeCard } from '../../../components/ui/AnimeCard'
import { animeApi } from '../api'
import { useBusqueda } from '../../../hooks/useAnime'
import { useAuth } from '../../../hooks/useAuth'
import { useQuery, useQueries } from '@tanstack/react-query'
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

const Categoria = ({ titulo, animes, layout = 'grid', onVerMas }: { titulo: string, animes: { id?: string, externalId?: string, imagenUrl?: string, titulo?: string, calificacionPromedio?: number | string, anio?: string | number }[], layout?: 'grid' | 'slider', onVerMas?: () => void }) => {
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
  const mobileColumns = [];
  if (isMobile) {
    // El bucle de Embla necesita más columnas de las que caben en pantalla: con pocos animes
    // (p. ej. "Recomendado para ti" trae 9) se repiten hasta tener al menos 6 columnas
    const MIN_ANIMES_BUCLE = 18;
    let base = animes;
    if (animes.length >= 3 && animes.length < MIN_ANIMES_BUCLE) {
      base = Array.from({ length: Math.ceil(MIN_ANIMES_BUCLE / animes.length) }, () => animes).flat();
    }
    const validLength = Math.floor(base.length / 3) * 3;
    const validAnimes = base.slice(0, validLength);
    
    for (let i = 0; i < validAnimes.length; i += 3) {
      mobileColumns.push(validAnimes.slice(i, i + 3));
    }
  }

  const renderCard = (anime: { id?: string, externalId?: string, imagenUrl?: string, titulo?: string, calificacionPromedio?: number | string, anio?: string | number }, i: number) => (
    <div role="button" tabIndex={0} 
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
  const navigate = useNavigate()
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

  const isBuscandoCategorias = !query.trim() && !genero && !tipo && !temporada && !demografia && !verTodos

  const queries = useQueries({
    queries: [
      { queryKey: ['animes', 'populares'], queryFn: () => animeApi.populares().then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'recomendados', usuario?.id], queryFn: () => (usuario ? animeApi.recomendaciones(usuario.id) : animeApi.populares('?page=2')).then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'clasicos'], queryFn: () => animeApi.populares('?anio=1998').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'romance'], queryFn: () => animeApi.populares('?genero=Romance').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'accion'], queryFn: () => animeApi.populares('?genero=Action').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'comedia'], queryFn: () => animeApi.populares('?genero=Comedy').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'terror'], queryFn: () => animeApi.populares('?genero=Horror').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'scifi'], queryFn: () => animeApi.populares('?genero=Sci-Fi').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'fantasia'], queryFn: () => animeApi.populares('?genero=Fantasy').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'deportes'], queryFn: () => animeApi.populares('?genero=Sports').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'misterio'], queryFn: () => animeApi.populares('?genero=Mystery').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
      { queryKey: ['animes', 'mecha'], queryFn: () => animeApi.populares('?genero=Mecha').then(res => Array.isArray(res.data) ? res.data : (res.data.animes ?? [])), enabled: isBuscandoCategorias },
    ]
  })

  const [
    { data: populares = [] },
    { data: recomendados = [] },
    { data: clasicos = [] },
    { data: romance = [] },
    { data: accion = [] },
    { data: comedia = [] },
    { data: terror = [] },
    { data: scifi = [] },
    { data: fantasia = [] },
    { data: deportes = [] },
    { data: misterio = [] },
    { data: mecha = [] }
  ] = queries

  const cargandoCategorias = queries.some(q => q.isLoading)

  // Búsqueda general por texto (existente)
  const { resultados, cargando: buscando } = useBusqueda(query)

  // Búsqueda por filtros locales
  const hayFiltros = genero || tipo || temporada || demografia || anio || verTodos

  const { data: animesFiltrados = [], isLoading: cargandoFiltros } = useQuery({
    queryKey: ['animes', 'filtrados', { genero, tipo, temporada, demografia, anio, page }],
    queryFn: async () => {
      const p = new URLSearchParams()
      if (genero)    p.set('genero',    genero)
      if (tipo)      p.set('tipo',      tipo)
      if (temporada) p.set('temporada', temporada)
      if (demografia) p.set('demografia', demografia)
      if (anio)       p.set('anio',       anio)
      p.set('page', page.toString())
      p.set('perPage', '60')
      
      const res = await animeApi.populares(`?${p.toString()}`)
      return Array.isArray(res.data) ? res.data : (res.data.animes ?? [])
    },
    enabled: !!hayFiltros
  })

  const animes = animesFiltrados
  const cargando = cargandoFiltros

  const [mostrarFiltros, setMostrarFiltros] = useState(false)
  // En móvil el texto largo no cabe junto al botón de Filtros
  const [buscadorEstrecho, setBuscadorEstrecho] = useState(() => window.innerWidth <= 768)
  useEffect(() => {
    const alRedimensionar = () => setBuscadorEstrecho(window.innerWidth <= 768)
    window.addEventListener('resize', alRedimensionar)
    return () => window.removeEventListener('resize', alRedimensionar)
  }, [])

  const handleSetGenero = (v: string) => { setGenero(v); setPage(1); setVerTodos(false); }
  const handleSetTipo = (v: string) => { setTipo(v); setPage(1); setVerTodos(false); }
  const handleSetTemporada = (v: string) => { setTemporada(v); setPage(1); setVerTodos(false); }
  const handleSetDemografia = (v: string) => { setDemografia(v); setPage(1); setVerTodos(false); }
  const handleSetAnio = (v: string) => { setAnio(v); setPage(1); setVerTodos(false); }

  const limpiarFiltros = () => { setGenero(''); setTipo(''); setTemporada(''); setDemografia(''); setAnio(''); setPage(1); setVerTodos(false); setQuery(''); }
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
              placeholder={buscadorEstrecho ? 'Busca un anime…' : '¿Qué tipo de anime quieres buscar?'}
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
                      {mostrar.map((anime: { id?: string, externalId?: string, imagenUrl?: string, titulo?: string, calificacionPromedio?: number | string, anio?: string | number, tipo?: string }) => (
                        <AnimeCard
                          key={anime.externalId ?? anime.id}
                          externalId={anime.externalId || ''}
                          titulo={anime.titulo || ''}
                          imagenUrl={anime.imagenUrl || ''}
                          tipo={anime.tipo}
                          anio={anime.anio ? Number(anime.anio) : undefined}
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
                          onClick={() => setPage(Math.max(1, page - 1))}
                        >
                          Anterior
                        </button>
                        <span className={styles.pageText}>Página {page}</span>
                        <button 
                          className={styles.pageBtn} 
                          disabled={mostrar.length < 40}
                          onClick={() => setPage(page + 1)}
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
