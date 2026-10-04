import React, { useState, useRef, useEffect } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../../lib/axios'
import { Download, Search, X, User, Tv, Save, Check, MoreVertical, Trash2, Upload, Send } from 'lucide-react'
import styles from './TierListPage.module.css'
import html2canvas from 'html2canvas'
import { useAuth } from '../../../hooks/useAuth'
import { CompartirTierListModal } from '../components/CompartirTierListModal'
import { GuardarPlantillaModal } from '../components/GuardarPlantillaModal'
import { PlantillasGrid } from '../components/PlantillasGrid'
import { TierListSidebar } from '../components/TierListSidebar'
import { TierBoard } from '../components/TierBoard'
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
    } catch {
      // error handled silently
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
    } catch {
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
    } catch {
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
    } catch {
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
    onError: () => {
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
    } catch {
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
    } catch {
      // error silent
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

            <TierBoard
              tiers={tiers}
              setTiers={setTiers}
              boardRef={boardRef}
              dragOverItemInfo={dragOverItemInfo}
              setDragOverItemInfo={setDragOverItemInfo}
              handleDragOver={handleDragOver}
              handleDragLeave={handleDragLeave}
              handleDrop={handleDrop}
              handleDragStart={handleDragStart}
              removeItem={removeItem}
              getImageUrl={getImageUrl}
              itemKey={itemKey}
            />

            <PlantillasGrid
              plantillas={plantillas}
              usuario={usuario}
              openDropdownId={openDropdownId}
              setOpenDropdownId={setOpenDropdownId}
              handleEliminarPlantilla={handleEliminarPlantilla}
              cargarPlantilla={cargarPlantilla}
            />
          </div>

          <TierListSidebar
            busqueda={busqueda}
            handleSearch={handleSearch}
            buscando={buscando}
            queryValida={queryValida}
            hasResults={hasResults}
            debouncedBusqueda={debouncedBusqueda}
            personajesRes={personajesRes}
            animesRes={animesRes}
            handleAddItem={handleAddItem}
            pool={pool}
            handleDragOver={handleDragOver}
            handleDragLeave={handleDragLeave}
            handleDrop={handleDrop}
            handleDragStart={handleDragStart}
            removeItem={removeItem}
            fileInputRef={fileInputRef}
            handleImageImport={handleImageImport}
            getImageUrl={getImageUrl}
            itemKey={itemKey}
          />
        </div>
      </div>

      <GuardarPlantillaModal
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        nombrePlantilla={nombrePlantilla}
        setNombrePlantilla={setNombrePlantilla}
        guardando={guardando}
        onGuardar={handleGuardarPlantilla}
      />

      <CompartirTierListModal 
        isOpen={modalCompartirAbierto}
        onClose={() => setModalCompartirAbierto(false)}
        imageSrc={tierListImage}
      />
    </Layout>
  )
}
