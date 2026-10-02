import React, { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Layout }          from '../../../components/shared/Layout'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useBiblioteca }   from '../../../hooks/useBiblioteca'
import { useBibliotecaManga } from '../../../hooks/useBibliotecaManga'
import { useAuthStore }    from '../../../store/authStore'
import { api }             from '../../../lib/axios'
import styles              from './BibliotecaPage.module.css'
import { AnimeCard }       from '../../../components/ui/AnimeCard'
import { ReviewModal }     from '../../anime/components/ReviewModal'
import { CrearListaModal } from '../components/CrearListaModal'
import { EditarListaModal } from '../components/EditarListaModal'
import { Heart, Clock, Eye, CheckSquare, Tv, Film, Trash2, Settings } from 'lucide-react'

// Función para determinar el ícono según el nombre de la lista
const getIconForList = (nombre: string) => {
  const nombreLower = nombre.toLowerCase()
  if (nombreLower.includes('me gusta')) return <Heart size={20} className={styles.folderIcon} color="#ff4757" />
  if (nombreLower.includes('por ver') || nombreLower.includes('plan to watch')) return <Clock size={20} className={styles.folderIcon} color="#ffa502" />
  if (nombreLower.includes('viendo') || nombreLower.includes('watching')) return <Eye size={20} className={styles.folderIcon} color="#27ae60" />
  if (nombreLower.includes('terminado') || nombreLower.includes('completed')) return <CheckSquare size={20} className={styles.folderIcon} color="#1e90ff" />
  if (nombreLower.includes('series')) return <Tv size={20} className={styles.folderIcon} color="#9c88ff" />
  if (nombreLower.includes('películas') || nombreLower.includes('peliculas') || nombreLower.includes('movies')) return <Film size={20} className={styles.folderIcon} color="#ff6b81" />
  return null
}

export const BibliotecaPage: React.FC = () => {
  const navigate = useNavigate()
  const usuario = useAuthStore(s => s.usuario)
  const tipoBiblioteca = 'anime'
  const animeBib = useBiblioteca(usuario?.id ?? null)
  const mangaBib = useBibliotecaManga(usuario?.id ?? null)
  
  const { lista, columnas, cargando, eliminar, crearLista, editarLista, agregar, eliminarLista } = 
    tipoBiblioteca === 'anime' ? animeBib : mangaBib
  
  const [showCrearModal, setShowCrearModal] = useState(false)
  const [showEditarModal, setShowEditarModal] = useState(false)
  
  const [searchParams, setSearchParams] = useSearchParams()
  const [_listaSeleccionada, _setListaSeleccionada] = useState<{ id: string, nombre: string, descripcion?: string, imagenUrl?: string, esPrivada?: boolean, esGuardada?: boolean, esColaborativa?: boolean, propietario?: { id: string } } | null>(null)
  const [confirmBiblModal, setConfirmBiblModal] = useState<{ animeId: string; propietarioId: string; listaNombre: string } | null>(null)

  useEffect(() => {
    const listQuery = searchParams.get('list')
    if (!listQuery) {
      _setListaSeleccionada(null)
    } else if (columnas.length > 0 && !_listaSeleccionada) {
      const found = columnas.find((c: { nombre: string }) => c.nombre === listQuery)
      if (found) _setListaSeleccionada(found)
    }
  }, [searchParams, columnas, _listaSeleccionada])

  const listaSeleccionada = _listaSeleccionada
  const setListaSeleccionada = (columna: { id: string, nombre: string, descripcion?: string, imagenUrl?: string, esPrivada?: boolean, esGuardada?: boolean, esColaborativa?: boolean, propietario?: { id: string } } | null) => {
    if (columna) {
      searchParams.set('list', columna.nombre)
      setSearchParams(searchParams)
      _setListaSeleccionada(columna)
    } else {
      searchParams.delete('list')
      setSearchParams(searchParams)
      _setListaSeleccionada(null)
    }
  }

  // Modal de búsqueda
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<{ id?: string, externalId?: string, titulo?: string, title?: { romaji?: string }, imagenUrl?: string, coverImage?: { large?: string }, tipo?: string }[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [addingStates, setAddingStates] = useState<Record<string, 'adding' | 'added' | 'error'>>({})

  // Reseñas del usuario
  const [resenas, setResenas] = useState<{ calificacion?: number, anime?: { externalId: string }, manga?: { externalId: string } }[]>([])
  const [reviewingAnime, setReviewingAnime] = useState<{ externalId?: string | number } | null>(null)

  useEffect(() => {
    if (usuario?.id) {
      api.get(`/api/resenas/usuario/${usuario.id}`)
        .then(res => setResenas(res.data.resenas || []))
        .catch(err => console.error('Error cargando reseñas', err))
    }
  }, [usuario])

  const handleCrearColumna = (datos: { nombre: string; descripcion?: string; imagenUrl?: string }) => {
    crearLista(datos)
    setShowCrearModal(false)
  }

  const handleEditarColumna = async (columnaId: string, datos: { nombre?: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }) => {
    await editarLista(columnaId, datos)
    setShowEditarModal(false)
    setListaSeleccionada(listaSeleccionada ? { ...listaSeleccionada, ...datos } : null)
  }

  // Búsqueda en tiempo real (debounced)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      setIsSearching(true)
      try {
        const { data } = await api.get(`/api/animes?busqueda=${encodeURIComponent(searchQuery)}`)
        setSearchResults(data.animes ? data.animes.slice(0, 20) : [])
      } catch (e) {
        console.error(e)
      } finally {
        setIsSearching(false)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleAgregarAnime = (anime: { id?: string, externalId?: string, titulo?: string, title?: { romaji?: string }, imagenUrl?: string, coverImage?: { large?: string }, tipo?: string }) => {
    if (!listaSeleccionada) return
    const propietarioId = listaSeleccionada.propietario?.id
    
    const key = anime.id || anime.externalId || anime.titulo || 'default';
    setAddingStates(prev => ({ ...prev, [key]: 'adding' }))

    // Proceso en segundo plano sin bloquear la UI
    const procesarAgregar = async () => {
      let localAnimeId = anime.id;
      if (!localAnimeId) {
        try {
          const { data } = await api.get(`/api/animes/${anime.externalId}`)
          localAnimeId = data.anime?.id
        } catch (e) {
          console.error("Error obteniendo detalles del anime", e);
          setAddingStates(prev => ({ ...prev, [key]: 'error' }))
          return;
        }
      }

      if (!localAnimeId) {
        setAddingStates(prev => ({ ...prev, [key]: 'error' }))
        return;
      }

      const animeCompleto = { ...anime, id: localAnimeId };
      (agregar as any)(localAnimeId, listaSeleccionada?.nombre, propietarioId, animeCompleto)
      setAddingStates(prev => ({ ...prev, [key]: 'added' }))
    }

    procesarAgregar();
  }

  const invitarMutation = useMutation({
    mutationFn: async () => {
      if (!listaSeleccionada) throw new Error('No list selected')
      const { data } = await api.post(`/api/biblioteca/invitar/${listaSeleccionada.id}`)
      return data
    },
    onSuccess: (data) => {
      navigator.clipboard.writeText(data.url)
      alert('¡Enlace de invitación copiado al portapapeles!')
    },
    onError: (error: unknown) => {
      const e = error as { response?: { data?: { mensaje?: string } } }
      alert(e.response?.data?.mensaje || 'Error al generar invitación')
    }
  })

  const handleInvitar = () => {
    invitarMutation.mutate()
  }

  const dejarGuardarMutation = useMutation({
    mutationFn: async () => {
      if (!listaSeleccionada) throw new Error('No list selected')
      await api.delete(`/api/biblioteca/columnas/${listaSeleccionada.id}/guardar`)
    },
    onSuccess: () => {
      window.location.reload()
    }
  })  // Render Vista Principal (Carpetas con nombres)
  if (!listaSeleccionada) {
    return (
      <Layout>
        <div className={styles.wrap}>
          <div className={styles.header}>
            <div>
              <h1 className={styles.titulo}>Mi Tablero</h1>
              <p className={styles.subtitulo}>Tus listas personalizadas</p>
              

            </div>
            {usuario?.id === lista[0]?.usuarioId || usuario?.id ? (
                <button 
                  style={{
                    background: 'var(--color-acento)',
                    color: '#1f2124',
                    fontWeight: 700,
                    fontSize: 'var(--text-sm)',
                    padding: '8px 16px',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    transition: 'background var(--transition-fast)',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--color-acento-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'var(--color-acento)'}
                  onClick={() => setShowCrearModal(true)}
                >
                  Agregar Lista
                </button>
            ) : null}
          </div>


          <div className={styles.folderGrid}>
            {cargando && columnas.length === 0 ? (
              <div className={styles.folderCard}>Cargando...</div>
            ) : (
              columnas.map((col: { id: string, nombre: string, descripcion?: string, imagenUrl?: string }) => {
                const animesEnColumna = lista.filter((e: { estados?: string[] }) => e.estados?.includes(col.nombre))

                
                return (
                  <div role="button" tabIndex={0} 
                    key={col.id} 
                    className={styles.folderCard}
                    onClick={() => setListaSeleccionada(col)}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', alignItems: 'flex-start' }}>
                    {col.imagenUrl && (
                      <div style={{ width: '100%', height: '120px', marginBottom: '12px', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                        <img src={col.imagenUrl} alt={col.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '12px' }}>
                      <div className={styles.folderName} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>{getIconForList(col.nombre)}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', marginLeft: '8px' }}>{col.nombre}</span>
                      </div>
                      <span className={styles.folderCount}>{animesEnColumna.length}</span>
                    </div>
                    {col.descripcion && (
                      <div style={{ marginTop: '8px', fontSize: 'var(--text-sm)', color: 'var(--color-texto-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {col.descripcion}
                      </div>
                    )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
        {showCrearModal && (
          <CrearListaModal 
            onClose={() => setShowCrearModal(false)}
            onCrear={handleCrearColumna}
          />
        )}
      </Layout>
    )
  }

  // Render Vista de Animes dentro de la Lista
  const animesEnColumna = lista.filter((e: { estados?: string[] }) => e.estados?.includes(listaSeleccionada?.nombre || ''))

  return (
    <Layout>
      <div className={styles.wrap}>
        {/* Imagen de portada de la lista */}
        {listaSeleccionada?.imagenUrl && (
          <div style={{ width: '100%', height: '220px', position: 'relative', marginBottom: '0', borderRadius: '12px', overflow: 'hidden' }}>
            <img
              src={listaSeleccionada.imagenUrl}
              alt={listaSeleccionada.nombre}
              style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.55)' }}
            />
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to bottom, transparent 10%, rgba(0,0,0,0.95) 100%)'
            }} />
            <div style={{ position: 'absolute', bottom: '20px', left: '24px', right: '24px' }}>
              <div className={styles.listHeaderContent}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <h1 
                      className={styles.listHeaderTitle}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setListaSeleccionada(null)}
                      title="Volver a mis listas"
                    >
                      {getIconForList(listaSeleccionada.nombre)} {listaSeleccionada.nombre}
                    </h1>
                    {!listaSeleccionada.esGuardada && !listaSeleccionada.esColaborativa && (
                      <button
                        onClick={() => setShowEditarModal(true)}
                        title="Editar Lista"
                        className={styles.btnSettingsList}
                      >
                        <Settings size={20} />
                      </button>
                    )}
                  </div>
                  {listaSeleccionada.descripcion && (
                    <p style={{ margin: '4px 0 0', color: 'rgba(255,255,255,0.75)', fontSize: '0.9rem' }}>{listaSeleccionada.descripcion}</p>
                  )}
                </div>
                <div className={styles.listHeaderActions}>
                  {!listaSeleccionada.esGuardada && !listaSeleccionada.esColaborativa && (
                    <>
                      <button
                        onClick={handleInvitar}
                        style={{
                          background: 'rgba(0,0,0,0.6)', color: 'var(--color-texto)', backdropFilter: 'blur(4px)',
                          fontWeight: 700, fontSize: '0.85rem',
                          padding: '6px 12px', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '6px',
                          cursor: 'pointer', transition: 'background var(--transition-fast)', flexShrink: 0
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,0,0,0.8)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,0,0,0.6)'}
                      >
                        Invitar Colaborador
                      </button>
                    </>
                  )}
                
                {listaSeleccionada.esGuardada ? (
                  <button
                    onClick={() => dejarGuardarMutation.mutate()}
                    style={{
                      background: 'rgba(0,0,0,0.6)', color: 'var(--color-texto)', backdropFilter: 'blur(4px)',
                      fontWeight: 700, fontSize: '0.85rem',
                      padding: '6px 12px', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '6px',
                      cursor: 'pointer', transition: 'background var(--transition-fast)', flexShrink: 0
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,0,0,0.8)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,0,0,0.6)'}
                    disabled={dejarGuardarMutation.isPending}
                  >
                    {dejarGuardarMutation.isPending ? 'Dejando...' : 'Dejar de guardar'}
                  </button>
                ) : (
                  <button
                    onClick={() => setShowSearch(true)}
                    style={{
                      background: 'var(--color-acento)', color: '#1f2124',
                      fontWeight: 700, fontSize: '0.85rem',
                      padding: '6px 12px', border: 'none', borderRadius: '6px',
                      cursor: 'pointer', transition: 'background var(--transition-fast)', flexShrink: 0
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--color-acento-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'var(--color-acento)'}
                  >
                    Añadir Anime
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        )}

        {/* Header sin imagen */}
        {!listaSeleccionada?.imagenUrl && (
          <div className={styles.listHeaderContent}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <h1 
                  className={styles.listHeaderTitle} 
                  style={{ textShadow: 'none', cursor: 'pointer' }}
                  onClick={() => setListaSeleccionada(null)}
                  title="Volver a mis listas"
                >
                  {getIconForList(listaSeleccionada.nombre)} {listaSeleccionada.nombre}
                </h1>
                {!listaSeleccionada.esGuardada && !listaSeleccionada.esColaborativa && (
                  <button
                    onClick={() => setShowEditarModal(true)}
                    title="Editar Lista"
                    className={styles.btnSettingsList}
                  >
                    <Settings size={18} />
                  </button>
                )}
              </div>
              {listaSeleccionada.descripcion && (
                <p style={{ margin: '4px 0 0', color: 'var(--color-texto-muted)', fontSize: '0.9rem' }}>{listaSeleccionada.descripcion}</p>
              )}
            <div className={styles.listHeaderActions}>
                  {!listaSeleccionada.esGuardada && !listaSeleccionada.esColaborativa && (
                    <>
                      <button
                        onClick={handleInvitar}
                        style={{
                          background: 'transparent', color: 'var(--color-texto)',
                          fontWeight: 700, fontSize: '0.85rem',
                          padding: '6px 12px', border: '1px solid var(--color-borde)', borderRadius: '6px',
                          cursor: 'pointer', transition: 'background var(--transition-fast)'
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        Invitar Colaborador
                      </button>
                    </>
                  )}

                  {listaSeleccionada.esGuardada ? (
                    <button
                      onClick={() => dejarGuardarMutation.mutate()}
                      style={{
                        background: 'transparent', color: 'var(--color-texto)',
                        fontWeight: 700, fontSize: '0.85rem',
                        padding: '6px 12px', border: '1px solid var(--color-borde)', borderRadius: '6px',
                        cursor: 'pointer', transition: 'background var(--transition-fast)'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      disabled={dejarGuardarMutation.isPending}
                    >
                      {dejarGuardarMutation.isPending ? 'Dejando...' : 'Dejar de guardar'}
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowSearch(true)}
                      style={{
                        background: 'var(--color-acento)', color: '#1f2124',
                        fontWeight: 700, fontSize: '0.85rem',
                        padding: '6px 12px', border: 'none', borderRadius: '6px',
                        cursor: 'pointer', transition: 'background var(--transition-fast)'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--color-acento-hover)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'var(--color-acento)'}
                    >
                      Añadir Anime
                    </button>
                  )}
                </div>
          </div>
        )}

        {animesEnColumna.length === 0 ? (
          <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-texto-muted)' }}>
            <p>Esta lista está vacía.</p>
          </div>
        ) : (
          <div className={styles.listaGrid}>
            {animesEnColumna.map((entrada: { id?: string, animeId?: string, mangaId?: string, estados?: string[], anime?: { titulo?: string, externalId?: string, imagenUrl?: string, tipo?: string, episodios?: string | number, calificacionPromedio?: number | string }, manga?: { titulo?: string, externalId?: string, imagenUrl?: string, tipo?: string, calificacionPromedio?: number | string } }) => {
              const item = entrada.anime || entrada.manga
              if (!item) return null
              
              const resena = resenas.find(r => r.anime?.externalId === item.externalId || r.manga?.externalId === item.externalId)
              
              return (
                <div key={entrada.id || entrada.animeId || entrada.mangaId} className={styles.listRow}
                  style={{ flexDirection: 'column', gap: '4px', padding: '8px' }}>
                  
                  <div style={{ width: '100%', position: 'relative' }}>
                    <AnimeCard
                      externalId={item.externalId || ''}
                      titulo={item.titulo || ''}
                      imagenUrl={item.imagenUrl || ''}
                      tipo={item.tipo}
                      onClick={() => item.externalId && navigate(`/${(tipoBiblioteca as any) === 'manga' ? 'manga' : 'anime'}/${item.externalId}`, { state: { initialData: item } })}
                    />
                    <button
                      onClick={(e: React.MouseEvent) => {
                        setConfirmBiblModal({ animeId: entrada.animeId || entrada.mangaId || '', propietarioId: listaSeleccionada?.propietario?.id || '', listaNombre: listaSeleccionada?.nombre || '' })
                      }}
                      style={{ position: 'absolute', top: 0, right: 0, background: 'none', border: 'none', color: '#666', cursor: 'pointer', padding: 0, lineHeight: 1 }}
                      title="Eliminar de la lista"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--color-texto-muted)' }}>
                    <span>
                      <span style={{ color: '#f1c40f' }}>★</span>{' '}
                      {Number(item.calificacionPromedio) > 0 ? Number(item.calificacionPromedio).toFixed(1) : '—'}
                    </span>

                    {(entrada.anime?.episodios || entrada.anime?.titulo?.toLowerCase().includes('one piece')) && (
                      <span style={{ opacity: 0.7 }}>
                        {entrada.anime?.titulo?.toLowerCase().includes('one piece') ? '+1000' : entrada.anime.episodios} ep.
                      </span>
                    )}

                    {resena?.calificacion && (
                      <span style={{ color: '#f1c40f', fontWeight: 700 }}><span>★</span> Tu nota: {resena.calificacion}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Modal de Búsqueda Flotante */}
        {showSearch && (
          <div role="button" tabIndex={0} style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.8)', zIndex: 9999,
            display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '10vh'
          }} onClick={() => setShowSearch(false)}>
            <div role="button" tabIndex={0} style={{
              background: '#121212', padding: '24px', borderRadius: '8px',
              width: '90%', maxWidth: '500px', border: '1px solid var(--color-borde)',
              display: 'flex', flexDirection: 'column', gap: '16px'
            }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Buscar Anime</h3>
                <button onClick={() => setShowSearch(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>✕</button>
              </div>
              <input
                autoFocus
                placeholder="Escribe el nombre del anime..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  width: '100%', padding: '12px', borderRadius: '4px',
                  background: 'rgba(0,0,0,0.4)', border: '1px solid var(--color-borde-suave)',
                  color: '#fff', fontSize: '1rem'
                }}
              />
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
                {isSearching ? (
                  <p style={{ color: 'var(--color-texto-muted)', textAlign: 'center' }}>Buscando...</p>
                ) : searchResults.length > 0 ? (
                  searchResults.map(anime => {
                    const yaEsta = listaSeleccionada ? lista.some((e: { animeId?: string | number, anime?: { externalId?: string | number }, estados?: string[] }) => 
                      (e.animeId === (anime.externalId || anime.id) || e.anime?.externalId === (anime.externalId || anime.id)) &&
                      e.estados?.includes(listaSeleccionada.nombre)
                    ) : false;

                    return (
                    <div role="button" tabIndex={0} 
                      key={anime.id || anime.externalId || anime.titulo}
                      style={{
                        display: 'flex', gap: '12px', padding: '8px', borderRadius: '4px',
                        background: 'rgba(0,0,0,0.4)', cursor: yaEsta ? 'default' : 'pointer', alignItems: 'center'
                      }}
                      onClick={() => !yaEsta && handleAgregarAnime(anime)}
                      onMouseEnter={e => !yaEsta && (e.currentTarget.style.background = 'rgba(0,0,0,0.6)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'rgba(0,0,0,0.4)')}
                    >
                      <img 
                        src={anime.imagenUrl || anime.coverImage?.large || 'https://placehold.co/40x56/1e2023/5c6066?text=?'} 
                        alt={anime.titulo || anime.title?.romaji || 'Anime'} 
                        style={{ width: '40px', height: '56px', objectFit: 'cover', borderRadius: '4px' }} 
                        onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => { e.currentTarget.src = 'https://placehold.co/40x56/1e2023/5c6066?text=?' }}
                      />
                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h4 style={{ fontSize: '0.9rem', margin: 0 }}>{anime.titulo || anime.title?.romaji}</h4>
                        {anime.tipo === 'MANGA' || anime.tipo === 'NOVEL' ? (
                          <span style={{ fontSize: '0.6rem', padding: '2px 6px', background: 'var(--color-primario)', borderRadius: '4px', fontWeight: 'bold' }}>
                            {anime.tipo === 'MANGA' ? 'Manga' : 'Novela'}
                          </span>
                        ) : null}
                      </div>
                      {addingStates[anime.id || anime.externalId || anime.titulo || 'default'] === 'adding' ? (
                        <span style={{ color: '#b0b3b8', fontSize: '0.8rem' }}>Añadiendo...</span>
                      ) : addingStates[anime.id || anime.externalId || anime.titulo || 'default'] === 'error' ? (
                        <span style={{ color: '#e74c3c', fontSize: '0.8rem', fontWeight: 'bold' }}>Error</span>
                      ) : yaEsta ? (
                        <span style={{ color: 'var(--color-texto-muted)', fontSize: '0.8rem', fontWeight: 'bold' }}>En lista</span>
                      ) : (
                        <span style={{ color: 'var(--color-acento)', fontSize: '0.8rem', fontWeight: 'bold' }}>+ Añadir</span>
                      )}
                    </div>
                  );
                  })
                ) : searchQuery ? (
                  <p style={{ color: 'var(--color-texto-muted)', textAlign: 'center' }}>No se encontraron resultados</p>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>

      {reviewingAnime && (
        <ReviewModal
          animeIdInicial={reviewingAnime.externalId?.toString()}
          animeInicial={reviewingAnime as any}
          onClose={() => setReviewingAnime(null)}
          onSaved={(res: unknown) => {
            setResenas((prev: unknown) => [...prev, res])
            setReviewingAnime(null)
          }}
        />
      )}
      {showCrearModal && (
        <CrearListaModal 
          onClose={() => setShowCrearModal(false)}
          onCrear={handleCrearColumna}
        />
      )}
      {/* Modales */}
      {showEditarModal && listaSeleccionada && (
        <EditarListaModal
          lista={listaSeleccionada}
          onClose={() => setShowEditarModal(false)}
          onEditar={handleEditarColumna}
          onEliminar={async (id) => {
            await eliminarLista(id)
            setListaSeleccionada(null)
            setShowEditarModal(false)
          }}
          userId={usuario?.id}
        />
      )}
      {/* Modal de confirmación para eliminar anime */}
      {confirmBiblModal && (
        <div role="button" tabIndex={0} style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', zIndex: 10000,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '16px'
        }} onClick={() => setConfirmBiblModal(null)}>
          <div role="button" tabIndex={0} style={{
            background: '#1f2124', borderRadius: '12px', padding: '24px',
            width: '100%', maxWidth: '360px', border: '1px solid var(--color-borde)',
            display: 'flex', flexDirection: 'column', gap: '16px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.6)'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ background: 'rgba(255,71,87,0.15)', borderRadius: '50%', padding: '10px', display: 'flex' }}>
                <Trash2 size={20} color="#ff4757" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Eliminar de la lista</h3>
            </div>
            <p style={{ margin: 0, color: 'var(--color-texto-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
              ¿Estás seguro de que quieres eliminar este anime de la lista? Esta acción no se puede deshacer.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setConfirmBiblModal(null)}
                style={{
                  background: 'transparent', border: '1px solid var(--color-borde)',
                  color: 'var(--color-texto)', padding: '8px 16px',
                  borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem'
                }}
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (confirmBiblModal) {
                    eliminar(confirmBiblModal.animeId, confirmBiblModal.propietarioId, confirmBiblModal.listaNombre)
                    setConfirmBiblModal(null)
                  }
                }}
                style={{
                  background: '#ff4757', border: 'none', color: '#fff',
                  padding: '8px 16px', borderRadius: '8px', cursor: 'pointer',
                  fontWeight: 700, fontSize: '0.9rem'
                }}
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}
