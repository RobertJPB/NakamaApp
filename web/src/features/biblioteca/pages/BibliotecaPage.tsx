import React, { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Layout }          from '../../../components/shared/Layout'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useBiblioteca }   from '../../../hooks/useBiblioteca'
import { useBibliotecaManga } from '../../../hooks/useBibliotecaManga'
import { useAuthStore }    from '../../../store/authStore'
import { bibliotecaApi } from '../api'
import styles              from './BibliotecaPage.module.css'
import { AnimeCard }       from '../../../components/ui/AnimeCard'
import { ReviewModal, ReviewModalAnime } from '../../anime/components/ReviewModal'
import { CrearListaModal } from '../components/CrearListaModal'
import { EditarListaModal } from '../components/EditarListaModal'
import { ConfirmEliminarAnimeModal } from '../components/ConfirmEliminarAnimeModal'
import { SearchModal } from '../components/SearchModal'
import { ListaGrid } from '../components/ListaGrid'
import { MoodPlaylists } from '../components/MoodPlaylists'
import { ListasComunidad } from '../components/ListasComunidad'
import { perteneceALista } from '../perteneceALista'
import { FolderGrid } from '../components/FolderGrid'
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
  const [reviewingAnime, setReviewingAnime] = useState<ReviewModalAnime | null>(null)

  useEffect(() => {
    if (usuario?.id) {
      bibliotecaApi.getResenasUsuario(usuario.id)
        .then(res => setResenas(res.data.resenas || []))
        .catch(() => {})
    }
  }, [usuario])

  const handleCrearColumna = (datos: { nombre: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }) => {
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
        const { data } = await bibliotecaApi.buscarAnimes(searchQuery)
        setSearchResults(data.animes ? data.animes.slice(0, 20) : [])
      } catch {
        // error silent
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
          const { data } = await bibliotecaApi.getAnime(anime.externalId)
          localAnimeId = data.anime?.id
        } catch {
          setAddingStates(prev => ({ ...prev, [key]: 'error' }))
          return;
        }
      }

      if (!localAnimeId) {
        setAddingStates(prev => ({ ...prev, [key]: 'error' }))
        return;
      }

      agregar(localAnimeId, listaSeleccionada?.nombre ?? '', propietarioId)
      setAddingStates(prev => ({ ...prev, [key]: 'added' }))
    }

    procesarAgregar();
  }

  const invitarMutation = useMutation({
    mutationFn: async () => {
      if (!listaSeleccionada) throw new Error('No list selected')
      // La API comprueba que la lista es tuya; el enlace se arma con el dominio actual para no
      // depender de FRONTEND_URL en el servidor
      await bibliotecaApi.invitar(listaSeleccionada.id)
      return `${window.location.origin}/lista/invite/${listaSeleccionada.id}`
    },
    onSuccess: async (url) => {
      try {
        await navigator.clipboard.writeText(url)
        alert('¡Enlace de invitación copiado al portapapeles!')
      } catch {
        window.prompt('Copia este enlace de invitación:', url)
      }
    },
    onError: (error: unknown) => {
      const e = error as { response?: { data?: { error?: string; mensaje?: string } } }
      alert(e.response?.data?.error || e.response?.data?.mensaje || 'Error al generar invitación')
    }
  })

  const handleInvitar = () => {
    invitarMutation.mutate()
  }

  const dejarGuardarMutation = useMutation({
    mutationFn: async () => {
      if (!listaSeleccionada) throw new Error('No list selected')
      await bibliotecaApi.dejarDeGuardar(listaSeleccionada.id)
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


          <FolderGrid
            cargando={cargando}
            columnas={columnas}
            lista={lista}
            setListaSeleccionada={setListaSeleccionada}
          />

          {tipoBiblioteca === 'anime' && (
            <MoodPlaylists
              usuarioId={usuario?.id}
              nombresListas={columnas.map((c: { nombre: string }) => c.nombre)}
            />
          )}
          {tipoBiblioteca === 'anime' && <ListasComunidad usuarioId={usuario?.id} />}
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
  const animesEnColumna = lista.filter((e: { estados?: string[]; usuarioId?: string }) => perteneceALista(e, listaSeleccionada))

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

        <ListaGrid
          animesEnColumna={animesEnColumna}
          resenas={resenas}
          tipoBiblioteca={tipoBiblioteca}
          listaSeleccionada={listaSeleccionada}
          setConfirmBiblModal={setConfirmBiblModal}
        />

        {/* Modal de Búsqueda Flotante */}
        <SearchModal
          isOpen={showSearch}
          onClose={() => setShowSearch(false)}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isSearching={isSearching}
          searchResults={searchResults}
          listaSeleccionada={listaSeleccionada}
          lista={lista}
          handleAgregarAnime={handleAgregarAnime}
          addingStates={addingStates}
        />
      </div>

      {reviewingAnime && (
        <ReviewModal
          animeIdInicial={reviewingAnime.externalId?.toString()}
          animeInicial={reviewingAnime}
          onClose={() => setReviewingAnime(null)}
          onSaved={(res: unknown) => {
            setResenas((prev) => [...prev, res as { calificacion?: number | undefined; anime?: { externalId: string; } | undefined; manga?: { externalId: string; } | undefined; }])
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
      <ConfirmEliminarAnimeModal
        isOpen={!!confirmBiblModal}
        onClose={() => setConfirmBiblModal(null)}
        onConfirm={() => {
          if (confirmBiblModal) {
            eliminar(confirmBiblModal.animeId, confirmBiblModal.propietarioId, confirmBiblModal.listaNombre)
            setConfirmBiblModal(null)
          }
        }}
      />
    </Layout>
  )
}
