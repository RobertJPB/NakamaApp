import React, { useState } from 'react'
import { useBiblioteca } from '../../../hooks/useBiblioteca'
import { useAuthStore }    from '../../../store/authStore'
import styles              from './BotonLista.module.css'
import { useNavigate } from 'react-router-dom'
import { Heart, Clock, Eye, CheckSquare, Tv, Film, Folder, Library } from 'lucide-react'

const getIconForList = (nombre: string) => {
  const nombreLower = nombre.toLowerCase()
  if (nombreLower.includes('me gusta')) return <Heart size={16} color="#ff4757" />
  if (nombreLower.includes('por ver') || nombreLower.includes('plan to watch')) return <Clock size={16} color="#ffa502" />
  if (nombreLower.includes('viendo') || nombreLower.includes('watching')) return <Eye size={16} color="#27ae60" />
  if (nombreLower.includes('terminado') || nombreLower.includes('completed')) return <CheckSquare size={16} color="#1e90ff" />
  if (nombreLower.includes('series')) return <Tv size={16} color="#9c88ff" />
  if (nombreLower.includes('películas') || nombreLower.includes('peliculas') || nombreLower.includes('movies')) return <Film size={16} color="#ff6b81" />
  return <Folder size={16} color="#a4b0be" />
}

export const BotonLista: React.FC<{ animeId: string, isManga?: boolean, onListaChange?: (estado?: string, agregado?: boolean) => void }> = ({ animeId, isManga, onListaChange }) => {
  const usuario                                 = useAuthStore(s => s.usuario)
  const { columnas, agregar, lista }            = useBiblioteca(usuario?.id ?? null)
  const [abierto,   setAbierto]                 = useState(false)
  const navigate                                = useNavigate()

  // animeId llega como externalId (MAL), pero las entradas guardan el id interno del anime:
  // se compara con ambos. Solo cuentan las entradas propias (la lista también trae las de
  // listas compartidas o guardadas de otros usuarios).
  type Entrada = { animeId: string, usuarioId?: string, estados?: string[], anime?: { externalId?: string | number } }
  const entradaActual = (lista as Entrada[] | undefined)?.find(e =>
    (!e.usuarioId || e.usuarioId === usuario?.id) &&
    (e.animeId === animeId || String(e.anime?.externalId ?? '') === String(animeId))
  )
  const [optimisticEstados, setOptimisticEstados] = useState<string[] | null>(null)
  
  // Usar el estado optimista si existe, de lo contrario la fuente de verdad
  const estadosActivos = optimisticEstados !== null ? optimisticEstados : (entradaActual?.estados || [])

  // Limpiar el estado optimista cuando la lista real se sincroniza
  React.useEffect(() => {
    setOptimisticEstados(null)
  }, [lista])

  const seleccionar = async (estado: string) => {
    // UI Optimista inmediata
    let nuevosEstados = [...estadosActivos]
    if (nuevosEstados.includes(estado)) {
      nuevosEstados = nuevosEstados.filter(e => e !== estado)
    } else {
      nuevosEstados.push(estado)
    }
    setOptimisticEstados(nuevosEstados)
    if (onListaChange) onListaChange(estado, nuevosEstados.includes(estado))
    
    try {
      await agregar(animeId, estado)
    } catch {
      setOptimisticEstados(estadosActivos)
      if (onListaChange) onListaChange(estado, estadosActivos.includes(estado)) // revert
    }
  }

  const botonTexto = 'Añadir a Lista'
  const Icono = <Library size={16} />


  return (
    <div className={styles.wrap}>
      <button 
        className={`${styles.btn} ${abierto ? styles.btnAbierto : ''} ${estadosActivos.length > 0 ? styles.btnAdded : ''}`} 
        onClick={() => {
          if (!usuario) {
            return navigate('/auth', { state: { message: 'Debes iniciar sesión para acceder a esta función' } })
          } else {
            setAbierto(p => !p)
          }
        }}
      >
        {Icono}
        {botonTexto}
      </button>

      {abierto && (
        <div className={styles.dropdown}>
          {columnas.map((col: { id: string, nombre: string }) => (
            <button
              key={col.id}
              className={`${styles.opcion} ${estadosActivos.includes(col.nombre) ? styles.opcionActiva : ''}`}
              onClick={() => seleccionar(col.nombre)}
            >
              {getIconForList(col.nombre)} {col.nombre}
            </button>
          ))}
          {columnas.length === 0 && (
            <div className={styles.opcion} style={{ color: 'var(--color-texto-muted)', cursor: 'default' }}>
              No tienes listas
            </div>
          )}
        </div>
      )}
    </div>
  )
}

