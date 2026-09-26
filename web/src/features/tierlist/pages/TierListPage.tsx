import React, { useState, useRef, useEffect } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { api } from '../../../lib/axios'
import { Download, Search, X, User, Tv, Save, Check, Share2, MoreVertical, Trash2, Upload } from 'lucide-react'
import styles from './TierListPage.module.css'
import html2canvas from 'html2canvas'
import { useAuth } from '../../../hooks/useAuth'
import { CompartirTierListModal } from '../components/CompartirTierListModal'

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
  const [tiers, setTiers] = useState<TierRow[]>(DEFAULT_TIERS)
  const [pool, setPool] = useState<TierItem[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [animesRes, setAnimesRes] = useState<TierItem[]>([])
  const [personajesRes, setPersonajesRes] = useState<TierItem[]>([])
  const boardRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [buscando, setBuscando] = useState(false)
  const [exportando, setExportando] = useState(false)

  // -- Plantillas --
  const [plantillas, setPlantillas] = useState<any[]>([])
  const [modalAbierto, setModalAbierto] = useState(false)
  const [modalCompartirAbierto, setModalCompartirAbierto] = useState(false)
  const [tierListImage, setTierListImage] = useState('')
  const [nombrePlantilla, setNombrePlantilla] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [titulo, setTitulo] = useState('')

  const [dragOverItemInfo, setDragOverItemInfo] = useState<{ id: string, tierId: string, position: 'left' | 'right' } | null>(null)
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null)

  const getImageUrl = (url: string) => {
    if (!url) return '';
    if (url.startsWith('data:') || url.startsWith('/')) return url;
    return `/api/animes/proxy-image?url=${encodeURIComponent(url)}`;
  };

  useEffect(() => {
    cargarPlantillas()
  }, [])

  const cargarPlantillas = async () => {
    try {
      const res = await api.get('/api/plantillas')
      setPlantillas(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchSeq = useRef(0)

  // -- Buscador unificado con feedback progresivo --
  // Cada tipo de resultado (animes / personajes) se muestra en cuanto llega,
  // y los resultados previos se mantienen visibles (atenuados) mientras la
  // nueva búsqueda está en curso, para que nunca parezca que no responde.
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setBusqueda(val)

    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current)
    }

    if (val.trim().length < 2) {
      searchSeq.current++
      setAnimesRes([])
      setPersonajesRes([])
      setBuscando(false)
      return
    }

    setBuscando(true)
    searchTimeout.current = setTimeout(() => {
      const seq = ++searchSeq.current

      const applyAnimes = (data: any) => {
        if (searchSeq.current !== seq) return
        const list = Array.isArray(data) ? data : (data?.animes ?? [])
        setAnimesRes(list.slice(0, 6))
      }

      const applyPersonajes = async (data: any) => {
        if (searchSeq.current !== seq) return
        let list = (Array.isArray(data) ? data : []).map((c: any) => ({
          id: `char_${c.id}`,
          externalId: String(c.id),
          titulo: c.nombre || 'Desconocido',
          imagenUrl: c.imagenUrl,
          esPersonaje: true
        }))

        setPersonajesRes(list.slice(0, 100))
      }

      const animeReq = api.get(`/api/animes?busqueda=${encodeURIComponent(val)}&limit=6`)
        .then(r => applyAnimes(r.data))
        .catch(() => { if (searchSeq.current === seq) setAnimesRes([]) })

      const personajesReq = api.get(`/api/animes/personajes?busqueda=${encodeURIComponent(val)}`)
        .then(r => applyPersonajes(r.data))
        .catch(() => { if (searchSeq.current === seq) setPersonajesRes([]) })

      // Apagar el indicador cuando terminen AMBOS (con el seq correcto)
      Promise.allSettled([animeReq, personajesReq]).then(() => {
        if (searchSeq.current === seq) setBuscando(false)
      })
    }, 200)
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
        // Fallback: si soltó en sí mismo sin mover, no hacemos nada
        // pero la lógica de abajo manejará el reordenamiento basado en X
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
          // Calcular posición de inserción dinámicamente si es posible
          let insertIdx = -1;
          const tierElement = document.getElementById(`tier-${targetId}`);
          if (tierElement) {
             const cards = Array.from(tierElement.querySelectorAll(`[data-item-key]`));
             for (let i = 0; i < cards.length; i++) {
               const rect = cards[i].getBoundingClientRect();
               // Ignorar la card que se está arrastrando si sigue en el DOM (en React a veces se queda fantasma)
               if (cards[i].getAttribute('data-item-key') === itemKey(item)) continue;
               
               if (e.clientX < rect.left + rect.width / 2) {
                 insertIdx = i;
                 break;
               }
             }
          }

          next = next.map(t => {
            if (t.id === targetId) {
              const cleanItems = [...t.items]; // Ya no contiene 'item' por el paso 1
              
              if (insertIdx !== -1) {
                // Ajustar insertIdx porque si venía de este mismo tier y estaba antes, el índice podría desfasarse,
                // pero como calculamos el rect visual sobre los elementos presentes, insertIdx será relativo a la lista visual actual.
                // Sin embargo, iteramos sobre cleanItems:
                cleanItems.splice(insertIdx, 0, item);
                return { ...t, items: cleanItems };
              } else if (dragOverItemInfo && dragOverItemInfo.tierId === targetId) {
                // Fallback visual
                const targetIdx = cleanItems.findIndex(i => itemKey(i) === dragOverItemInfo.id)
                if (targetIdx !== -1) {
                  const finalIdx = dragOverItemInfo.position === 'left' ? targetIdx : targetIdx + 1
                  cleanItems.splice(finalIdx, 0, item)
                  return { ...t, items: cleanItems }
                }
              }
              // Al final si no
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
    } catch (err) {}
    setDragOverItemInfo(null)
  }

  const handleImageImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona una imagen válida.')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const base64 = event.target?.result as string
      const newItem: TierItem = {
        id: `custom_${Date.now()}`,
        externalId: `custom_${Date.now()}`,
        titulo: file.name.split('.')[0] || 'Personalizado',
        imagenUrl: base64,
        esPersonaje: true
      }
      setPool(prev => [...prev, newItem])
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
    reader.readAsDataURL(file)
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

  const handleGuardarPlantilla = async () => {
    if (!nombrePlantilla.trim() || !boardRef.current) return
    setGuardando(true)
    boardRef.current.classList.add(styles.exporting)
    try {
      // Capturar la miniatura de la tier list
      const canvas = await html2canvas(boardRef.current, {
        useCORS: true,
        backgroundColor: '#1a1a1a',
        scale: 0.5 // Menor resolución para la portada
      })
      const coverImage = canvas.toDataURL('image/jpeg', 0.5)

      await api.post('/api/plantillas', {
        nombre: nombrePlantilla,
        datos: JSON.stringify({ filas: tiers, coverImage })
      })
      setModalAbierto(false)
      setNombrePlantilla('')
      cargarPlantillas()
    } catch (err) {
      console.error(err)
      alert('Hubo un error al guardar la plantilla.')
    } finally {
      boardRef.current?.classList.remove(styles.exporting)
      setGuardando(false)
    }
  }

  const handleCompartir = async () => {
    if (!boardRef.current) return
    setExportando(true)
    boardRef.current.classList.add(styles.exporting)
    try {
      const canvas = await html2canvas(boardRef.current, {
        useCORS: true,
        backgroundColor: '#1a1a1a'
      })
      const base64Image = canvas.toDataURL('image/png')
      setTierListImage(base64Image)
      setModalCompartirAbierto(true)
    } catch (err) {
      console.error(err)
      alert('Error al capturar la imagen.')
    } finally {
      boardRef.current.classList.remove(styles.exporting)
      setExportando(false)
    }
  }

  const handleEliminarPlantilla = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!window.confirm('¿Seguro que deseas eliminar esta plantilla?')) {
      setOpenDropdownId(null)
      return
    }
    try {
      await api.delete(`/api/plantillas/${id}`)
      setPlantillas(prev => prev.filter(p => p.id !== id))
    } catch (err) {
      alert('Error al eliminar la plantilla')
    }
    setOpenDropdownId(null)
  }

  const cargarPlantilla = (datosStr: string | any, nombrePlantilla: string) => {
    try {
      // Soporte para la nueva estructura con coverImage
      let datosACargar = typeof datosStr === 'string' ? JSON.parse(datosStr) : datosStr
      if (datosACargar.filas) {
        setTiers(datosACargar.filas)
      } else {
        // Formato antiguo (directamente el array de tiers)
        setTiers(datosACargar)
      }
      setPool([])
      setTitulo(nombrePlantilla)
      
      // Asegurar que suba usando scrollIntoView en el board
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
                          e.stopPropagation(); // Evitar que el contenedor tierRow lo capture
                          const rect = e.currentTarget.getBoundingClientRect();
                          const x = e.clientX - rect.left;
                          const position = x < rect.width / 2 ? 'left' : 'right';
                          setDragOverItemInfo({ id: itemKey(item), tierId: tier.id, position });
                        }}
                        onDragLeave={() => {
                          // setDragOverItemInfo(null) se hace en handleDragLeave del tierRow o handleDrop
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDrop(e, tier.id);
                        }}
                        title={item.titulo + (item.animeTitulo ? ` (${item.animeTitulo})` : '')}
                      >
                        {/* Usar el proxy del backend para evitar problemas de CORS con html2canvas y s4.anilist.co */}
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
                  {plantillas.map(p => {
                    let imagenDestacada = null
                    try {
                      // Intentar leer la miniatura capturada
                      const d = typeof p.datos === 'string' ? JSON.parse(p.datos) : p.datos
                      if (d.coverImage) {
                        imagenDestacada = d.coverImage
                      } else {
                        // Fallback antiguo: extraer primera imagen
                        const items = [...(d.pozo || []), ...(d.filas || d || []).flatMap((f:any) => f.items || [])]
                        imagenDestacada = items.find(i => i && i.imagenUrl)?.imagenUrl || null
                      }
                    } catch (e) {}

                    return (
                      <div key={p.id} className={styles.plantillaCard} onClick={() => cargarPlantilla(p.datos, p.nombre)}>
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
                    <span className={styles.spinner} /> Buscando "{busqueda.trim()}"...
                  </div>
                )}
                {!buscando && !hasResults && (
                  <div className={styles.searchStatus}>
                    Sin resultados para "{busqueda.trim()}"
                  </div>
                )}
                {personajesRes.length > 0 && (
                  <>
                    <div className={styles.resultSection}>
                      <User size={12} /> Personajes
                    </div>
                    {personajesRes.map(res => (
                      <div key={`char_${res.externalId}`} className={styles.resultItem} onClick={() => handleAddItem(res)}>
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
                    {animesRes.map(res => (
                      <div key={res.externalId} className={styles.resultItem} onClick={() => handleAddItem(res)}>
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
        <div className={styles.modalOverlay} onClick={() => setModalAbierto(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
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
