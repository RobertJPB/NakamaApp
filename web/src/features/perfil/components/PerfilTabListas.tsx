import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Folder, Heart, Clock, Eye, CheckSquare, Settings, Trash2, X } from 'lucide-react'
import { api } from '../../../lib/axios'
import { AnimeCard } from '../../../components/ui/AnimeCard'
import { CrearListaModal } from '../../biblioteca/components/CrearListaModal'
import { EditarListaModal } from '../../biblioteca/components/EditarListaModal'
import styles from '../pages/PerfilPage.module.css'

interface Props {
  perfilId: string
  esMiPerfil: boolean
  listaSeleccionadaParam: string | null
  onListaSelect: (listaNombre: string | null) => void
  resenas: { anime?: { externalId: string }, animeId?: string, calificacion: number }[]
}

const tipoAnimeLabel = (tipo: string) => {
  const map: Record<string, string> = {
    'TV': 'Anime', 'TV_SHORT': 'Corto', 'MOVIE': 'Película', 'OVA': 'OVA', 'ONA': 'ONA', 'SPECIAL': 'Especial', 'MUSIC': 'Música'
  }
  return map[tipo.toUpperCase()] || tipo
}

export const PerfilTabListas: React.FC<Props> = ({ perfilId, esMiPerfil, listaSeleccionadaParam, onListaSelect, resenas }) => {
  const queryClient = useQueryClient()

  // -- Queries --
  const { data: listaPublicaRaw = [], isLoading: cargandoListas } = useQuery({
    queryKey: ['biblioteca', perfilId],
    queryFn: async () => {
      const res = await api.get(`/api/biblioteca/${perfilId}`)
      return res.data.lista ?? []
    },
    enabled: !!perfilId
  })

  const { data: columnasRaw = [], isLoading: cargandoColumnas } = useQuery({
    queryKey: ['columnas', perfilId],
    queryFn: async () => {
      const res = await api.get(`/api/biblioteca/${perfilId}/columnas`)
      return res.data.columnas ?? []
    },
    enabled: !!perfilId
  })

  // -- Derived State --
  const columnasVisibles = esMiPerfil ? columnasRaw : columnasRaw.filter((c: { esPrivada?: boolean }) => !c.esPrivada)
  const listaPublica = esMiPerfil ? listaPublicaRaw : listaPublicaRaw.filter((e: { estados?: string[] }) => {
    if (!e.estados || e.estados.length === 0) return true;
    return e.estados.some((est: string) => columnasVisibles.some((c: { nombre: string }) => c.nombre === est))
  })

  const listaSeleccionada = listaSeleccionadaParam ? columnasVisibles.find((c: { nombre: string }) => c.nombre === listaSeleccionadaParam) : null

  // -- Local State --
  const [showCrearModal, setShowCrearModal] = useState(false)
  const [showEditarModal, setShowEditarModal] = useState(false)
  const [confirmModal, setConfirmModal] = useState<{ animeId: string; listaNombre: string } | null>(null)
  
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [addingStates, setAddingStates] = useState<Record<string, 'adding' | 'added' | 'error'>>({})

  // -- Search --
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 500)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const { data: searchResults = [], isLoading: isSearching } = useQuery({
    queryKey: ['animes-search', debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery.trim()) return []
      const { data } = await api.get(`/api/animes?busqueda=${encodeURIComponent(debouncedQuery)}`)
      return data.animes ? data.animes.slice(0, 20) : []
    },
    enabled: !!debouncedQuery.trim(),
    staleTime: 5 * 60 * 1000
  })

  // -- Mutations --
  const deleteAnimeMutation = useMutation({
    mutationFn: async ({ animeId, listaNombre }: { animeId: string, listaNombre: string }) => {
      await api.post(`/api/biblioteca/${animeId}/eliminar`, { propietarioId: perfilId, listaNombre })
    },
    onMutate: async ({ animeId, listaNombre }) => {
      await queryClient.cancelQueries({ queryKey: ['biblioteca', perfilId] })
      const prev = queryClient.getQueryData(['biblioteca', perfilId])
      queryClient.setQueryData(['biblioteca', perfilId], (old: { animeId: string, anime?: { externalId: string }, estados?: string[] }[] | undefined) => {
        if (!old) return old
        return old.map((e: { animeId: string, anime?: { externalId: string }, estados?: string[] }) => {
          if (e.animeId === animeId || e.anime?.externalId === animeId) {
            return { ...e, estados: e.estados?.filter((s: string) => s !== listaNombre) }
          }
          return e
        })
      })
      setConfirmModal(null)
      return { prev }
    },
    onError: (err, variables, context) => {
      if (context?.prev) queryClient.setQueryData(['biblioteca', perfilId], context.prev)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['biblioteca', perfilId] })
    }
  })

  const addAnimeMutation = useMutation({
    mutationFn: async ({ anime, listaNombre }: { anime: { id?: string, externalId?: string, titulo?: string }, listaNombre: string }) => {
      const key = anime.id || anime.externalId || anime.titulo
      setAddingStates(prev => ({ ...prev, [key as string]: 'adding' }))
      await api.post('/api/biblioteca', { animeId: anime.externalId, estado: listaNombre, propietarioId: perfilId, animeInfo: anime })
      setAddingStates(prev => ({ ...prev, [key as string]: 'added' }))
    },
    onMutate: async ({ anime, listaNombre }) => {
      await queryClient.cancelQueries({ queryKey: ['biblioteca', perfilId] })
      const prev = queryClient.getQueryData(['biblioteca', perfilId])
      queryClient.setQueryData(['biblioteca', perfilId], (old: { animeId: string, anime?: { externalId: string }, estados?: string[] }[] | undefined) => {
        if (!old) return old
        const existe = old.find((e: { animeId: string, anime?: { externalId: string } }) => e.animeId === anime.externalId || e.anime?.externalId === anime.externalId)
        if (existe) {
          if (!existe.estados?.includes(listaNombre)) {
            return old.map((e: { animeId: string, anime?: { externalId: string }, estados?: string[] }) => e.animeId === existe.animeId || e.anime?.externalId === anime.externalId
              ? { ...e, estados: [...(e.estados||[]), listaNombre] } : e)
          }
          return old
        }
        return [...old, {
          animeId: anime.externalId,
          estado: listaNombre,
          estados: [listaNombre],
          anime: { ...anime, id: anime.externalId },
          episodiosVistos: 0,
          calificacion: 0
        }]
      })
      return { prev }
    },
    onError: (err, { anime }, context) => {
      const key = anime.id || anime.externalId || anime.titulo
      setAddingStates(prev => ({ ...prev, [key as string]: 'error' }))
      if (context?.prev) queryClient.setQueryData(['biblioteca', perfilId], context.prev)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['biblioteca', perfilId] })
    }
  })

  const crearListaMutation = useMutation({
    mutationFn: async (datos: { nombre: string; descripcion?: string; imagenUrl?: string }) => {
      await api.post('/api/biblioteca/columnas', {
        nombre: datos.nombre,
        descripcion: datos.descripcion,
        imagenUrl: datos.imagenUrl
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['columnas', perfilId] })
      setShowCrearModal(false)
    }
  })

  const isLoading = cargandoListas || cargandoColumnas

  return (
    <div className={styles.listaWrap}>
      {!listaSeleccionada ? (
        <>
          {/* Header de Listas */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Tus Listas</h2>
            {esMiPerfil && (
              <button onClick={() => setShowCrearModal(true)} className={styles.btnPrimarioPequeño}>
                Añadir Lista
              </button>
            )}
          </div>

          <div className={styles.folderGrid}>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={styles.folderCard} style={{ minHeight: 150, cursor: 'default', pointerEvents: 'none', animation: 'pulse 1.5s ease-in-out infinite', animationDelay: `${i * 0.15}s` }} />
              ))
            ) : columnasVisibles.length === 0 ? (
              <div className={styles.vacioWrap} style={{ gridColumn: '1 / -1' }}>
                <p className={styles.vacio}>Aún no hay listas creadas.</p>
              </div>
            ) : (
              columnasVisibles.map((col: { id: string, nombre: string, imagenUrl?: string, descripcion?: string }) => {
                const animesEnColumna = listaPublica.filter((e: { estados?: string[] }) => e.estados?.includes(col.nombre))
                
                let Icon = Folder
                let iconColor = 'var(--color-texto-muted)'
                const nombreLower = col.nombre.toLowerCase()
                if (nombreLower.includes('favorito') || nombreLower.includes('me gusta')) { Icon = Heart; iconColor = '#ff4757'; }
                else if (nombreLower.includes('por ver') || nombreLower.includes('plan to watch')) { Icon = Clock; iconColor = '#ffa502'; }
                else if (nombreLower.includes('viendo') || nombreLower.includes('watching')) { Icon = Eye; iconColor = '#2ed573'; }
                else if (nombreLower.includes('terminado') || nombreLower.includes('completed')) { Icon = CheckSquare; iconColor = '#1e90ff'; }
                
                return (
                  <div role="button" tabIndex={0} key={col.id} className={styles.folderCard} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => onListaSelect(col.nombre)}>
                    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', alignItems: 'flex-start' }}>
                      {col.imagenUrl && (
                        <div style={{ width: '100%', height: '120px', marginBottom: '12px', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                          <img src={col.imagenUrl} alt={col.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '12px' }}>
                        <span className={styles.folderName} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <Icon size={18} color={iconColor} style={{ flexShrink: 0 }} /> 
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{col.nombre}</span>
                        </span>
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

          {showCrearModal && (
            <CrearListaModal 
              onClose={() => setShowCrearModal(false)}
              userId={perfilId}
              onCrear={(datos) => crearListaMutation.mutate(datos)}
            />
          )}
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {(() => {
                let ListIcon = Folder
                let listIconColor = 'var(--color-texto-muted)'
                const nombreLower = listaSeleccionada.nombre.toLowerCase()
                if (nombreLower.includes('favorito') || nombreLower.includes('me gusta')) { ListIcon = Heart; listIconColor = '#ff4757'; }
                else if (nombreLower.includes('por ver') || nombreLower.includes('plan to watch')) { ListIcon = Clock; listIconColor = '#ffa502'; }
                else if (nombreLower.includes('viendo') || nombreLower.includes('watching')) { ListIcon = Eye; listIconColor = '#2ed573'; }
                else if (nombreLower.includes('terminado') || nombreLower.includes('completed')) { ListIcon = CheckSquare; listIconColor = '#1e90ff'; }
                
                return (
                  <h2 
                    onClick={() => onListaSelect(null)}
                    style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
                    title="Volver a listas"
                  >
                    <ListIcon size={20} color={listIconColor} />
                    {listaSeleccionada.nombre}
                    
                    {esMiPerfil && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); setShowEditarModal(true); }}
                        style={{ background: 'none', border: 'none', color: 'var(--color-texto-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', marginLeft: '8px', padding: 0 }}
                        title="Editar lista"
                      >
                        <Settings size={18} />
                      </button>
                    )}
                  </h2>
                )
              })()}
            </div>
            {esMiPerfil && (
              <button onClick={() => setShowSearch(true)} className={styles.btnPrimarioPequeño} style={{ padding: '4px 8px', fontSize: '0.75rem' }}>
                Añadir Contenido
              </button>
            )}
          </div>

          <div className={styles.listaGrid}>
            {listaPublica.filter((e: { estados?: string[] }) => e.estados?.includes(listaSeleccionada.nombre)).length === 0 ? (
              <div className={styles.vacioWrap} style={{ gridColumn: '1 / -1' }}>
                <p className={styles.vacio}>No hay contenido en esta lista.</p>
              </div>
            ) : (
              listaPublica.filter((e: { estados?: string[] }) => e.estados?.includes(listaSeleccionada.nombre)).map((entrada: { animeId: string, anime?: { externalId: string, titulo: string, imagenUrl: string, tipo: string, calificacionPromedio: number, estadoEmision: string, episodios: number } }) => {
                const resena = resenas.find(r => r.anime?.externalId === entrada.anime?.externalId || r.animeId === entrada.animeId)
                return (
                  <div role="button" tabIndex={0} key={entrada.animeId} className={styles.listRow}
                    style={{ flexDirection: 'column', gap: '4px', padding: '8px', cursor: 'pointer' }}
                    onClick={() => window.location.href = `/anime/${entrada.anime?.externalId}`}
                  >
                    <div style={{ width: '100%' }}>
                      <AnimeCard
                        externalId={entrada.anime?.externalId || ''}
                        titulo={entrada.anime?.titulo || ''}
                        imagenUrl={entrada.anime?.imagenUrl || ''}
                        tipo={entrada.anime?.tipo}
                        estado={""}
                        calificacion={0}
                      />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '0.75rem', color: '#b0b3b8', padding: '0 2px', position: 'relative', width: '100%' }}>
                      {esMiPerfil && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setConfirmModal({ animeId: entrada.animeId, listaNombre: listaSeleccionada.nombre })
                          }}
                          style={{ position: 'absolute', top: 0, right: 0, background: 'none', border: 'none', color: '#666', cursor: 'pointer', padding: 0, lineHeight: 1 }}
                          title="Eliminar de la lista"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}

                      <span>
                        <span style={{ color: '#f1c40f' }}>★</span>{' '}
                        {Number((entrada.anime as any)?.calificacionPromedio) > 0 ? Number((entrada.anime as any).calificacionPromedio).toFixed(1) : '—'}
                        {entrada.anime?.estadoEmision && (
                          <span style={{ marginLeft: '6px', opacity: 0.7 }}>
                            · {entrada.anime.estadoEmision === 'RELEASING' ? 'En emisión' : entrada.anime.estadoEmision === 'FINISHED' ? 'Finalizado' : entrada.anime.estadoEmision === 'NOT_YET_RELEASED' ? 'Próx.' : ''}
                          </span>
                        )}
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
              })
            )}
          </div>

          {/* Modal Editar Lista */}
          {showEditarModal && (
            <EditarListaModal
              onClose={() => setShowEditarModal(false)}
              lista={listaSeleccionada}
              onEditar={async () => {
                queryClient.invalidateQueries({ queryKey: ['columnas', perfilId] })
                setShowEditarModal(false)
              }}
              onEliminar={async () => {
                queryClient.invalidateQueries({ queryKey: ['columnas', perfilId] })
                setShowEditarModal(false)
                onListaSelect(null)
              }}
            />
          )}

          {/* Modal Búsqueda de Animes */}
          {showSearch && (
            <div role="button" tabIndex={0} className={styles.modalOverlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => setShowSearch(false)}>
              <div role="button" tabIndex={0} className={styles.modalSearchContent} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0 }}>Añadir Anime</h3>
                  <button onClick={() => setShowSearch(false)} style={{ background: 'none', border: 'none', color: '#999', cursor: 'pointer' }}><X size={24} /></button>
                </div>
                <input
                  autoFocus
                  type="text"
                  placeholder="Buscar anime por nombre..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className={styles.modalSearchInput}
                />
                
                {isSearching && <p style={{ color: '#888', marginTop: 12 }}>Buscando...</p>}
                
                {!isSearching && searchResults.length > 0 && (
                  <div className={styles.searchResults}>
                    {searchResults.map((anime: { id: string, externalId: string, titulo: string, imagenUrl: string, tipo: string, calificacionPromedio: number }) => {
                      const key = anime.id || anime.externalId || anime.titulo
                      const addingState = addingStates[key]
                      return (
                        <div key={key} className={styles.searchResultItem}>
                          <img src={anime.imagenUrl || '/placeholder.jpg'} alt={anime.titulo} />
                          <div className={styles.searchResultInfo}>
                            <h4>{anime.titulo}</h4>
                            <span style={{ fontSize: '0.8rem', color: '#888' }}>{tipoAnimeLabel(anime.tipo || 'TV')} · ★ {Number(anime.calificacionPromedio || 0).toFixed(1)}</span>
                          </div>
                          <button
                            className={`${styles.btnPrimarioPequeño} ${addingState === 'added' ? styles.btnSuccess : ''}`}
                            onClick={() => addAnimeMutation.mutate({ anime, listaNombre: listaSeleccionada.nombre })}
                            disabled={addingState === 'adding' || addingState === 'added'}
                            style={{ marginLeft: 'auto', padding: '6px 12px', minWidth: 80 }}
                          >
                            {addingState === 'adding' ? '...' : addingState === 'added' ? '✓' : 'Añadir'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
                
                {!isSearching && searchQuery && searchResults.length === 0 && (
                  <p style={{ color: '#888', marginTop: 12 }}>No se encontraron resultados.</p>
                )}
              </div>
            </div>
          )}

          {/* Modal de confirmación para eliminar */}
          {confirmModal && (
            <div role="button" tabIndex={0} className={styles.modalOverlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => setConfirmModal(null)} style={{ zIndex: 9999 }}>
              <div role="button" tabIndex={0} className={styles.modalContent} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.stopPropagation()}>
                <h3 style={{ marginTop: 0 }}>¿Eliminar de la lista?</h3>
                <p>El anime será removido de <strong>{confirmModal.listaNombre}</strong>.</p>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                  <button onClick={() => setConfirmModal(null)} className={styles.btnAction} style={{ background: 'transparent' }}>
                    Cancelar
                  </button>
                  <button 
                    onClick={() => deleteAnimeMutation.mutate(confirmModal)}
                    className={styles.btnAction} 
                    style={{ background: 'var(--color-peligro)', color: '#fff', border: 'none' }}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
