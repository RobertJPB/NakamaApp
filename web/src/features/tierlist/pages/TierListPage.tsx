import React, { useState, useRef, useEffect } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import { Download, Search, X, User, Tv, Save, Check, MoreVertical, Trash2, Upload, Send } from 'lucide-react'
import styles from './TierListPage.module.css'
import html2canvas from 'html2canvas'
import { useAuth } from '../../../hooks/useAuth'
import { CompartirTierListModal } from '../components/CompartirTierListModal'
import { uploadToStorage } from '../../../lib/uploadToStorage'

interface TierItem {
  id: string
  externalId: string
  titulo: string
  imagenUrl: string
  esPersonaje?: boolean
  animeTitulo?: string
}

type TierRow = {
  id: string
  label: string
  color: string
  items: TierItem[]
}

const DEFAULT_TIERS: TierRow[] = [
  { id: 'S', label: 'S', color: '#ff7f7f', items: [] },
  { id: 'A', label: 'A', color: '#ffbf7f', items: [] },
  { id: 'B', label: 'B', color: '#ffff7f', items: [] },
  { id: 'C', label: 'C', color: '#7fff7f', items: [] },
  { id: 'D', label: 'D', color: '#7fbfff', items: [] },
]

export const TierListPage: React.FC = () => {
  const { usuario } = useAuth()
  const queryClient = useQueryClient()
  const [tiers, setTiers] = useState<TierRow[]>(DEFAULT_TIERS)
  const [pool, setPool] = useState<TierItem[]>([])
  
  const [busqueda, setBusqueda] = useState('')
  const [debouncedBusqueda, setDebouncedBusqueda] = useState('')

  const boardRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [exportando, setExportando] = useState(false)

  // -- Plantillas --
  const [modalAbierto, setModalAbierto] = useState(false)
  const [modalCompartirAbierto, setModalCompartirAbierto] = useState(false)
  const [tierListImage, setTierListImage] = useState('')
  const [nombrePlantilla, setNombrePlantilla] = useState('')
  const [guardando, setGuardando] = useState(false)


  const [dragOverItemInfo, setDragOverItemInfo] = useState<{ id: string, tierId: string, position: 'left' | 'right' } | null>(null)
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null)

  const getImageUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('data:') || url.startsWith('/')) return url;
    return `/api/animes/proxy-image?url=${encodeURIComponent(url)}`;
  };

  // Queries para plantillas
  const { data: plantillas = [] } = useQuery({
    queryKey: ['tierlist-plantillas'],
    queryFn: async () => {
      const res = await api.get('/api/plantillas')
      return res.data
    }
  })

  // Debounce de búsqueda
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedBusqueda(busqueda)
    }, 200)
    return () => clearTimeout(timer)
  }, [busqueda])

  const isValidSearch = debouncedBusqueda.trim().length >= 2

  const { data: animesRes = [], isLoading: cargandoAnimes } = useQuery({
    queryKey: ['tierlist-search-animes', debouncedBusqueda],
    queryFn: async () => {
      const val = debouncedBusqueda
      const res = await api.get(`/api/animes?busqueda=${encodeURIComponent(val)}&limit=6`)
      const data = Array.isArray(res.data) ? res.data : (res.data?.animes ?? [])
      return data.slice(0, 6)
    },
    enabled: isValidSearch,
    staleTime: 5 * 60 * 1000
  })

  const { data: personajesRes = [], isLoading: cargandoPersonajes } = useQuery({
    queryKey: ['tierlist-search-personajes', debouncedBusqueda],
    queryFn: async () => {
      const val = debouncedBusqueda
      const res = await api.get(`/api/animes/personajes?busqueda=${encodeURIComponent(val)}`)
      const list = (Array.isArray(res.data) ? res.data : []).map((c: { id: string, nombre?: string, imagenUrl?: string, animeTitulo?: string }) => ({
        id: `char_${c.id}`,
        externalId: String(c.id),
        titulo: c.nombre || 'Desconocido',
        imagenUrl: c.imagenUrl,
        esPersonaje: true,
        animeTitulo: c.animeTitulo
      }))
      return list.slice(0, 100)
    },
    enabled: isValidSearch,
    staleTime: 5 * 60 * 1000
  })

  const buscando = isValidSearch && (cargandoAnimes || cargandoPersonajes)

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBusqueda(e.target.value)
  }

  const handleAddItem = (item: TierItem) => {
    const key = item.esPersonaje ? `char_${item.externalId}` : item.externalId.toString()
    const existsInTiers = tiers.some(t => t.items.some(i => (i.esPersonaje ? `char_${i.externalId}` : i.externalId.toString()) === key))
    const existsInPool  = pool.some(i => (i.esPersonaje ? `char_${i.externalId}` : i.externalId.toString()) === key)
    if (!existsInTiers && !existsInPool) {
      setPool(prev => [...prev, item])
    }
  }

  const removeItem = (item: TierItem) => {
    const key = item.esPersonaje ? `char_${item.externalId}` : item.externalId.toString()
    setPool(prev => prev.filter(i => (i.esPersonaje ? `char_${i.externalId}` : i.externalId.toString()) !== key))
    setTiers(prev => prev.map(t => ({
      ...t,
      items: t.items.filter(i => (i.esPersonaje ? `char_${i.externalId}` : i.externalId.toString()) !== key)
    })))
  }

  // -- Drag & Drop Nativo --
  const handleDragStart = (e: React.DragEvent, item: TierItem, sourceId: string) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ item, sourceId }))
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    e.currentTarget.classList.add(styles.dragOver)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove(styles.dragOver)
    setDragOverItemInfo(null)
  }

  const itemKey = (i: TierItem) => i.esPersonaje ? `char_${i.externalId}` : i.externalId.toString()

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    e.currentTarget.classList.remove(styles.dragOver)
    try {
      const data = JSON.parse(e.dataTransfer.getData('text/plain'))
      const { item, sourceId } = data

      if (sourceId === targetId && !dragOverItemInfo) {
        // Fallback
      }

      if (sourceId === 'pool') {
        setPool(prev => prev.filter(i => itemKey(i) !== itemKey(item)))
      }

      setTiers(prev => {
        let next = [...prev];

        // 1. Remover de source
        if (sourceId !== 'pool') {
          next = next.map(t => t.id === sourceId ? { ...t, items: t.items.filter(i => itemKey(i) !== itemKey(item)) } : t)
        }

        // 2. Añadir a target
        if (targetId !== 'pool') {
          let insertIdx = -1;
          const tierElement = document.getElementById(`tier-${targetId}`);
          if (tierElement) {
             const cards = Array.from(tierElement.querySelectorAll(`[data-item-key]`));
             for (let i = 0; i < cards.length; i++) {
               const rect = cards[i].getBoundingClientRect();
               if (cards[i].getAttribute('data-item-key') === itemKey(item)) continue;
               
               if (e.clientX < rect.left + rect.width / 2) {
                 insertIdx = i;
                 break;
               }
             }
          }

          next = next.map(t => {
            if (t.id === targetId) {
              const cleanItems = [...t.items];
              
              if (insertIdx !== -1) {
                cleanItems.splice(insertIdx, 0, item);
                return { ...t, items: cleanItems };
              } else if (dragOverItemInfo && dragOverItemInfo.tierId === targetId) {
                const targetIdx = cleanItems.findIndex(i => itemKey(i) === dragOverItemInfo.id)
                if (targetIdx !== -1) {
                  const finalIdx = dragOverItemInfo.position === 'left' ? targetIdx : targetIdx + 1
                  cleanItems.splice(finalIdx, 0, item)
                  return { ...t, items: cleanItems }
                }
              }
              return { ...t, items: [...cleanItems, item] }
            }
            return t;
          })
        }

        return next;
      })

      if (targetId === 'pool') {
        setPool(prev => [...prev, item])
      }
    } catch (err) {
      console.warn('Error during drop', err)
    }
    setDragOverItemInfo(null)
  }

  const handleImageImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona una imagen válida.')
      return
    }

    try {
      const uploadedUrl = await uploadToStorage('plantillas', `${usuario?.id || 'anon'}/custom-${Date.now()}-${file.name}`, file)
      const newItem: TierItem = {
        id: `custom_${Date.now()}`,
        externalId: `custom_${Date.now()}`,
        titulo: file.name.split('.')[0] || 'Personalizado',
        imagenUrl: uploadedUrl,
        esPersonaje: true
      }
      setPool(prev => [...prev, newItem])
    } catch (err) {
      console.error(err)
      alert('Hubo un error al subir la imagen.')
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  // -- Acciones --
  const handleExport = async () => {
    if (!boardRef.current) return
    setExportando(true)
    boardRef.current.classList.add(styles.exporting)
    try {
      const canvas = await html2canvas(boardRef.current, {
        useCORS: true,
        backgroundColor: '#1a1a1a'
      })
      const image = canvas.toDataURL('image/png')
      const link = document.createElement('a')
      link.href = image
      link.download = 'nakama-tierlist.png'
      link.click()
    } catch (err) {
      alert('Hubo un error al exportar la imagen. Verifica que el navegador lo permita.')
    } finally {
      boardRef.current?.classList.remove(styles.exporting)
      setExportando(false)
    }
  }

  const handleShare = async () => {
    if (!boardRef.current) return
    setExportando(true)
    boardRef.current.classList.add(styles.exporting)
    try {
      const canvas = await html2canvas(boardRef.current, {
        useCORS: true,
        backgroundColor: '#1a1a1a'
      })
      const image = canvas.toDataURL('image/png')
      setTierListImage(image)
      setModalCompartirAbierto(true)
    } catch (err) {
      alert('Hubo un error al generar la imagen para compartir.')
    } finally {
      boardRef.current?.classList.remove(styles.exporting)
      setExportando(false)
    }
  }

  const guardarPlantillaMutation = useMutation({
    mutationFn: async (payload: { nombre: string, datos: string }) => {
      await api.post('/api/plantillas', payload)
    },
    onSuccess: () => {
      setModalAbierto(false)
      setNombrePlantilla('')
      queryClient.invalidateQueries({ queryKey: ['tierlist-plantillas'] })
    },
    onError: (err) => {
      console.error(err)
      alert('Hubo un error al guardar la plantilla.')
    }
  })

  const handleGuardarPlantilla = async () => {
    if (!nombrePlantilla.trim() || !boardRef.current) return
    setGuardando(true)
    boardRef.current.classList.add(styles.exporting)
    try {
      const canvas = await html2canvas(boardRef.current, {
        useCORS: true,
        backgroundColor: '#1a1a1a',
        scale: 0.5
      })
      const coverImageBase64 = canvas.toDataURL('image/jpeg', 0.5)
      
      const res = await fetch(coverImageBase64)
      const blob = await res.blob()
      const file = new File([blob], `template-cover-${Date.now()}.jpg`, { type: 'image/jpeg' })
      const uploadedCoverUrl = await uploadToStorage('plantillas', `${usuario?.id || 'anon'}/cover-${Date.now()}.jpg`, file)

      await guardarPlantillaMutation.mutateAsync({
        nombre: nombrePlantilla,
        datos: JSON.stringify({ filas: tiers, coverImage: uploadedCoverUrl })
      })
    } catch (err) {
      console.error(err)
      alert('Hubo un error al guardar la plantilla.')
    } finally {
      boardRef.current?.classList.remove(styles.exporting)
      setGuardando(false)
    }
  }



  const eliminarPlantillaMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/plantillas/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tierlist-plantillas'] })
  })

  const handleEliminarPlantilla = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!window.confirm('¿Seguro que deseas eliminar esta plantilla?')) {
      setOpenDropdownId(null)
      return
    }
    eliminarPlantillaMutation.mutate(id, {
      onError: () => alert('Error al eliminar la plantilla')
    })
    setOpenDropdownId(null)
  }

  const cargarPlantilla = (datosStr: string | Record<string, unknown>) => {
    try {
      const datosACargar = typeof datosStr === 'string' ? JSON.parse(datosStr) : datosStr
      if (datosACargar.filas) {
        setTiers(datosACargar.filas)
      } else {
        setTiers(datosACargar)
      }
      setPool([])

      
      setTimeout(() => {
        if (boardRef.current) {
          boardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      }, 150)
    } catch(e) {
      console.error(e)
    }
  }

  const hasResults = animesRes.length > 0 || personajesRes.length > 0
  const queryValida = busqueda.trim().length >= 2

  return (
    <Layout>
      <div className={styles.page}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Creador de Tier Lists</h1>
            <p className={styles.subtitle}>Ordena, clasifica y comparte tus favoritos.</p>
          </div>
        </div>

        <div className={styles.layout}>
          {/* Columna Izquierda: Tablero y Acciones */}
          <div className={styles.mainCol}>
            {/* Acciones del Tablero (Arriba) */}
            <div className={styles.boardActions}>
              <button className={styles.btnDescargar} onClick={handleExport} disabled={exportando}>
                <Download size={18} />
                {exportando ? 'Guardando...' : 'Descargar Imagen'}
              </button>
              {usuario && (
                <>
                  <button className={styles.btnGuardar} onClick={() => setModalAbierto(true)}>
                    <Save size={18} />
                    Guardar Plantilla
                  </button>
                  <button className={styles.btnGuardar} onClick={handleShare} disabled={exportando}>
                    <Send size={18} />
                    Compartir
                  </button>
                </>
              )}
            </div>

            <div className={styles.tierBoard} ref={boardRef}>
              {tiers.map((tier) => (
                <div
                  id={`tier-${tier.id}`}
                  key={tier.id}
                  className={styles.tierRow}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, tier.id)}
                >
                  <div className={styles.tierLabel} style={{ backgroundColor: tier.color }}>
                    <span
                      contentEditable
                      suppressContentEditableWarning
                      className={styles.tierLabelEditable}
                      onBlur={(e) => {
                        const val = e.currentTarget.textContent || '';
                        setTiers(prev => prev.map(t => t.id === tier.id ? { ...t, label: val } : t));
                      }}
                    >
                      {tier.label}
                    </span>
                  </div>
                  <div className={styles.tierContent}>
                    {tier.items.map(item => (
                      <div
                        data-item-key={itemKey(item)}
                        key={itemKey(item)}
                        className={`${styles.animeCard} ${
                          dragOverItemInfo?.id === itemKey(item)
                            ? dragOverItemInfo.position === 'left' ? styles.dragIndicatorLeft : styles.dragIndicatorRight
                            : ''
                        }`}
                        draggable
                        onDragStart={(e) => handleDragStart(e, item, tier.id)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation(); 
                          const rect = e.currentTarget.getBoundingClientRect();
                          const x = e.clientX - rect.left;
                          const position = x < rect.width / 2 ? 'left' : 'right';
                          setDragOverItemInfo({ id: itemKey(item), tierId: tier.id, position });
                        }}
                        onDragLeave={() => {}}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDrop(e, tier.id);
                        }}
                        title={item.titulo + (item.animeTitulo ? ` (${item.animeTitulo})` : '')}
                      >
                        {item.imagenUrl && (
                          <img 
                            src={getImageUrl(item.imagenUrl)} 
                            alt={item.titulo} 
                            crossOrigin="anonymous" 
                            className={styles.animeImg}
                            onError={(e) => { 
                              if (e.currentTarget.src !== item.imagenUrl && !item.imagenUrl.startsWith('data:')) {
                                e.currentTarget.removeAttribute('crossOrigin');
                                e.currentTarget.src = item.imagenUrl;
                              } else {
                                e.currentTarget.style.display = 'none'; 
                              }
                            }} 
                          />
                        )}
                        <span className={styles.animeFallbackText}>{item.titulo}</span>
                        <button className={styles.removeBtn} onClick={() => removeItem(item)}>
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Plantillas de la Comunidad */}
            <div className={styles.plantillasSeccion}>
              <h2 className={styles.plantillasTitulo}>Plantillas de la Comunidad</h2>
              {plantillas.length === 0 ? (
                <p style={{ color: 'var(--color-texto-muted)', fontSize: 14 }}>Aún no hay plantillas guardadas.</p>
              ) : (
                <div className={styles.plantillasGrid}>
                  {plantillas.map((p: { id: string, nombre: string, usuarioId: string, usuario: { username: string }, datos: string | { filas?: { items?: { imagenUrl?: string }[] }[], pozo?: { imagenUrl?: string }[], coverImage?: string } }) => {
                    let imagenDestacada = null
                    try {
                      const d = typeof p.datos === 'string' ? JSON.parse(p.datos) : p.datos
                      if (d.coverImage) {
                        imagenDestacada = d.coverImage
                      } else {
                        const items = [...(d.pozo || []), ...(d.filas || d || []).flatMap((f: { items?: unknown[] }) => f.items || [])]
                        imagenDestacada = items.find((i: { imagenUrl?: string } | undefined) => i && i.imagenUrl)?.imagenUrl || null
                      }
                    } catch (e) {
                      console.warn('Error parsing template data', e)
                    }

                    return (
                      <div role="button" tabIndex={0} key={p.id} className={styles.plantillaCard} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => cargarPlantilla(p.datos)}>
                        {usuario && usuario.id === p.usuarioId && (
                          <div className={styles.plantillaOptions}>
                            <button 
                              className={styles.btnOptions} 
                              onClick={(e) => { e.stopPropagation(); setOpenDropdownId(openDropdownId === p.id ? null : p.id) }}
                            >
                              <MoreVertical size={16} />
                            </button>
                            {openDropdownId === p.id && (
                              <div className={styles.dropdownMenu}>
                                <button className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`} onClick={(e) => handleEliminarPlantilla(p.id, e)}>
                                  <Trash2 size={14} /> Eliminar
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                        <div className={styles.plantillaPortada}>
                          {imagenDestacada ? (
                            <img 
                              src={imagenDestacada.startsWith('data:') ? imagenDestacada : `/api/animes/proxy-image?url=${encodeURIComponent(imagenDestacada)}`} 
                              alt={p.nombre} 
                              loading="lazy" 
                              crossOrigin="anonymous" 
                            />
                          ) : (
                            <div className={styles.plantillaFallback}><Tv size={32} /></div>
                          )}
                        </div>
                        <div className={styles.plantillaInfo}>
                          <h4 className={styles.plantillaName}>{p.nombre}</h4>
                          <span className={styles.plantillaAuthor}>Por @{p.usuario.username}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Zona de Búsqueda y Pozo */}
          <div className={styles.sidebar}>
            <div className={styles.searchBox}>
              <Search size={16} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Buscar animes o personajes..."
                className={styles.searchInput}
                value={busqueda}
                onChange={handleSearch}
                maxLength={60}
                autoComplete="off"
                autoCapitalize="off"
                aria-label="Buscar animes o personajes"
              />
              {buscando && (
                <span className={styles.searchSpinner} title="Buscando...">
                  <span className={styles.spinner} />
                </span>
              )}
            </div>

            {queryValida && (hasResults || buscando) && (
              <div className={`${styles.searchResults} ${buscando ? styles.searchResultsLoading : ''}`}>
                {buscando && personajesRes.length === 0 && animesRes.length === 0 && (
                  <div className={styles.searchStatus}>
                    <span className={styles.spinner} /> Buscando "{debouncedBusqueda.trim()}"...
                  </div>
                )}
                {!buscando && !hasResults && (
                  <div className={styles.searchStatus}>
                    Sin resultados para "{debouncedBusqueda.trim()}"
                  </div>
                )}
                {personajesRes.length > 0 && (
                  <>
                    <div className={styles.resultSection}>
                      <User size={12} /> Personajes
                    </div>
                    {personajesRes.map((res: any) => (
                      <div role="button" tabIndex={0} key={`char_${res.externalId}`} className={styles.resultItem} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => handleAddItem(res)}>
                        <img src={res.imagenUrl} alt={res.titulo} className={`${styles.resultImg} ${styles.resultImgChar}`} />
                        <div>
                          <span className={styles.resultTitle}>{res.titulo}</span>
                          {res.animeTitulo && (
                            <span className={styles.resultAnime}>{res.animeTitulo}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </>
                )}
                {animesRes.length > 0 && (
                  <>
                    <div className={styles.resultSection}>
                      <Tv size={12} /> Animes
                    </div>
                    {animesRes.map((res: TierItem) => (
                      <div role="button" tabIndex={0} key={res.externalId} className={styles.resultItem} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => handleAddItem(res)}>
                        <img src={res.imagenUrl} alt={res.titulo} className={styles.resultImg} />
                        <span className={styles.resultTitle}>{res.titulo}</span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}

            <div className={styles.poolHeader}>
              <h3 className={styles.poolTitle}>
                Disponibles (Arrastra desde aquí)
              </h3>
              <button 
                onClick={() => fileInputRef.current?.click()} 
                className={styles.btnImportar}
              >
                <Upload size={14} /> Importar
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageImport} 
                accept="image/*" 
                style={{ display: 'none' }} 
              />
            </div>

            <div
              className={styles.pool}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, 'pool')}
            >
              {pool.length === 0 && <span style={{ color: 'var(--color-texto-muted)', fontSize: '12px', padding: '8px' }}>Busca animes o personajes para añadirlos aquí.</span>}
              {pool.map(item => (
                <div
                  key={itemKey(item)}
                  className={styles.animeCard}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item, 'pool')}
                  title={item.titulo + (item.animeTitulo ? ` (${item.animeTitulo})` : '')}
                >
                  {item.imagenUrl && (
                    <img 
                      src={getImageUrl(item.imagenUrl)} 
                      alt={item.titulo} 
                      crossOrigin="anonymous" 
                      className={styles.animeImg} 
                      onError={(e) => { 
                        if (e.currentTarget.src !== item.imagenUrl && !item.imagenUrl.startsWith('data:')) {
                          e.currentTarget.removeAttribute('crossOrigin');
                          e.currentTarget.src = item.imagenUrl;
                        } else {
                          e.currentTarget.style.display = 'none'; 
                        }
                      }}
                    />
                  )}
                  <span className={styles.animeFallbackText}>{item.titulo}</span>
                  <button className={styles.removeBtn} onClick={() => removeItem(item)}>
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Guardar Plantilla */}
      {modalAbierto && (
        <div role="button" tabIndex={0} className={styles.modalOverlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => setModalAbierto(false)}>
          <div role="button" tabIndex={0} className={styles.modalContent} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={e => e.stopPropagation()}>
            <h3>Guardar Plantilla</h3>
            <p style={{ fontSize: 14, color: 'var(--color-texto-suave)', marginBottom: 16 }}>
              Dale un nombre a tu plantilla para que otros puedan usarla.
            </p>
            <input
              type="text"
              placeholder="Ej: Personajes de Jujutsu Kaisen"
              className={styles.modalInput}
              value={nombrePlantilla}
              onChange={e => setNombrePlantilla(e.target.value)}
              autoFocus
            />
            <div className={styles.modalActions}>
              <button className={styles.btnCancel} onClick={() => setModalAbierto(false)}>Cancelar</button>
              <button 
                className={styles.btnSubmit} 
                onClick={handleGuardarPlantilla} 
                disabled={!nombrePlantilla.trim() || guardando}
              >
                {guardando ? 'Guardando...' : <><Check size={16}/> Guardar</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <CompartirTierListModal 
        isOpen={modalCompartirAbierto}
        onClose={() => setModalCompartirAbierto(false)}
        imageSrc={tierListImage}
      />
    </Layout>
  )
}
