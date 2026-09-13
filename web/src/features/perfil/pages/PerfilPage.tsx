import React, { useState, useEffect } from 'react'
import { useParams, Link, useSearchParams }    from 'react-router-dom'
import { Layout }       from '../../../components/shared/Layout'
import { api, getCached } from '../../../lib/axios'
import { useAuth }      from '../../../hooks/useAuth'
import { AnimeCard }    from '../../../components/ui/AnimeCard'
import { ResenaCard }   from '../../anime/components/ResenaCard'
import { PublicacionCard } from '../../comunidad/components/PublicacionCard'
import { FeedItemInteractions } from '../../feed/components/FeedItemInteractions'
import { FollowListModal } from '../components/FollowListModal'
import { CrearListaModal } from '../../biblioteca/components/CrearListaModal'
import { EditarListaModal } from '../../biblioteca/components/EditarListaModal'
import { LogroCard } from '../components/LogroCard'
import { Heart, Clock, Eye, CheckSquare, Layers, PlusCircle, ArrowLeft, Folder, Trash2, X, Settings, BarChart2, Lock, Trophy } from 'lucide-react'
import styles           from './PerfilPage.module.css'

type Tab = 'resenas' | 'listas' | 'actividad' | 'medallas'

const tipoAnimeLabel = (tipo: string) => {
  const map: Record<string, string> = {
    'TV': 'Anime', 'TV_SHORT': 'Corto', 'MOVIE': 'Película', 'OVA': 'OVA', 'ONA': 'ONA', 'SPECIAL': 'Especial', 'MUSIC': 'Música'
  }
  return map[tipo.toUpperCase()] || tipo
}

// Pixel-art SVG icons per achievement category
const PIXEL_ICONS: Record<string, string> = {
  ANIME: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="1" y="2" width="14" height="10" fill="#f90"/><rect x="2" y="3" width="12" height="8" fill="#1a73e8"/>
    <rect x="5" y="5" width="6" height="4" fill="#fff"/><rect x="6" y="6" width="2" height="2" fill="#f90"/>
    <rect x="3" y="13" width="10" height="1" fill="#f90"/><rect x="5" y="12" width="6" height="1" fill="#ccc"/>
  </svg>`,
  RESENA: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="2" y="1" width="10" height="13" fill="#fffde7"/><rect x="3" y="2" width="8" height="11" fill="#fff9c4"/>
    <rect x="3" y="3" width="6" height="1" fill="#888"/><rect x="3" y="5" width="7" height="1" fill="#888"/>
    <rect x="3" y="7" width="5" height="1" fill="#888"/><rect x="3" y="9" width="6" height="1" fill="#888"/>
    <rect x="9" y="8" width="4" height="1" fill="#f55"/><rect x="10" y="7" width="1" height="3" fill="#f55"/>
    <rect x="11" y="9" width="2" height="4" fill="#f90"/>
  </svg>`,
  COMPLETADO: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="4" y="1" width="8" height="2" fill="#f90"/><rect x="3" y="3" width="10" height="6" fill="#ffd700"/>
    <rect x="4" y="4" width="8" height="4" fill="#ffb300"/><rect x="6" y="5" width="4" height="2" fill="#ffe082"/>
    <rect x="5" y="9" width="6" height="2" fill="#f90"/><rect x="3" y="11" width="10" height="2" fill="#ffd700"/>
    <rect x="2" y="13" width="12" height="2" fill="#ccc"/>
  </svg>`,
  PELICULA: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="1" y="2" width="14" height="10" fill="#222"/><rect x="1" y="2" width="14" height="2" fill="#111"/>
    <rect x="1" y="10" width="14" height="2" fill="#111"/><rect x="2" y="3" width="2" height="1" fill="#fff"/>
    <rect x="6" y="3" width="2" height="1" fill="#fff"/><rect x="10" y="3" width="2" height="1" fill="#fff"/>
    <rect x="2" y="10" width="2" height="1" fill="#fff"/><rect x="6" y="10" width="2" height="1" fill="#fff"/>
    <rect x="10" y="10" width="2" height="1" fill="#fff"/><rect x="4" y="4" width="8" height="6" fill="#1a73e8"/>
    <rect x="6" y="5" width="4" height="4" fill="#f90"/><rect x="13" y="1" width="2" height="3" fill="#555"/>
  </svg>`,
  COMUNIDAD: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="1" y="5" width="3" height="3" fill="#f90"/><rect x="12" y="5" width="3" height="3" fill="#f90"/>
    <rect x="2" y="8" width="5" height="4" fill="#f90"/><rect x="9" y="8" width="5" height="4" fill="#f90"/>
    <rect x="5" y="6" width="6" height="2" fill="#ffd700"/><rect x="4" y="8" width="8" height="2" fill="#ffd700"/>
    <rect x="5" y="3" width="2" height="2" fill="#f90"/><rect x="9" y="3" width="2" height="2" fill="#f90"/>
  </svg>`,
  SEGUIDOR: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="4" y="3" width="3" height="3" fill="#e53935"/><rect x="9" y="3" width="3" height="3" fill="#e53935"/>
    <rect x="2" y="5" width="5" height="4" fill="#e53935"/><rect x="9" y="5" width="5" height="4" fill="#e53935"/>
    <rect x="1" y="7" width="14" height="4" fill="#e53935"/><rect x="3" y="11" width="10" height="3" fill="#e53935"/>
    <rect x="5" y="14" width="6" height="1" fill="#e53935"/><rect x="4" y="6" width="8" height="5" fill="#ff5252"/>
    <rect x="6" y="4" width="4" height="4" fill="#ff5252"/>
  </svg>`,
  MANGA: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="2" y="1" width="12" height="14" fill="#c62828"/><rect x="3" y="2" width="10" height="12" fill="#fff"/>
    <rect x="4" y="3" width="4" height="5" fill="#e0e0e0"/><rect x="9" y="3" width="4" height="5" fill="#e0e0e0"/>
    <rect x="4" y="9" width="8" height="1" fill="#555"/><rect x="4" y="11" width="7" height="1" fill="#555"/>
    <rect x="5" y="4" width="2" height="3" fill="#888"/><rect x="10" y="4" width="2" height="3" fill="#888"/>
    <rect x="2" y="1" width="1" height="14" fill="#7f0000"/>
  </svg>`,
  ABANDONADO: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="4" y="1" width="8" height="2" fill="#555"/><rect x="3" y="2" width="10" height="6" fill="#444"/>
    <rect x="5" y="3" width="2" height="2" fill="#222"/><rect x="9" y="3" width="2" height="2" fill="#222"/>
    <rect x="4" y="6" width="8" height="1" fill="#666"/>
    <rect x="5" y="8" width="2" height="6" fill="#555"/><rect x="9" y="8" width="2" height="6" fill="#555"/>
    <rect x="3" y="13" width="4" height="2" fill="#555"/><rect x="9" y="13" width="4" height="2" fill="#555"/>
    <rect x="7" y="7" width="2" height="1" fill="#e53935"/>
  </svg>`,
  GENEROS: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="7" y="1" width="2" height="2" fill="#e53935"/><rect x="9" y="2" width="2" height="2" fill="#f90"/>
    <rect x="11" y="4" width="2" height="2" fill="#ffd700"/><rect x="11" y="7" width="2" height="2" fill="#43b581"/>
    <rect x="9" y="10" width="2" height="2" fill="#1a73e8"/><rect x="6" y="11" width="2" height="2" fill="#7c4dff"/>
    <rect x="3" y="10" width="2" height="2" fill="#e91e63"/><rect x="2" y="7" width="2" height="2" fill="#f90"/>
    <rect x="3" y="4" width="2" height="2" fill="#ffd700"/><rect x="5" y="2" width="2" height="2" fill="#43b581"/>
    <rect x="6" y="6" width="4" height="4" fill="#ffd700"/><rect x="7" y="7" width="2" height="2" fill="#fff"/>
  </svg>`,
  CUENTA: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="7" y="9" width="2" height="6" fill="#8B5E3C"/><rect x="5" y="13" width="6" height="2" fill="#8B5E3C"/>
    <rect x="5" y="4" width="2" height="2" fill="#43b581"/><rect x="9" y="4" width="2" height="2" fill="#43b581"/>
    <rect x="3" y="6" width="2" height="2" fill="#43b581"/><rect x="11" y="6" width="2" height="2" fill="#43b581"/>
    <rect x="6" y="2" width="4" height="6" fill="#43b581"/><rect x="5" y="3" width="6" height="4" fill="#66bb6a"/>
    <rect x="7" y="4" width="2" height="2" fill="#a5d6a7"/>
  </svg>`,
  GUERRERO: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="2" y="12" width="3" height="2" fill="#8B5E3C"/><rect x="11" y="2" width="3" height="2" fill="#8B5E3C"/>
    <rect x="3" y="10" width="2" height="3" fill="#8B5E3C"/><rect x="11" y="3" width="2" height="3" fill="#8B5E3C"/>
    <rect x="4" y="8" width="9" height="2" fill="#ccc" transform="rotate(-45 8 9)"/>
    <rect x="4" y="4" width="8" height="1" fill="#aaa"/><rect x="3" y="5" width="10" height="6" fill="#bbb"/>
    <rect x="5" y="6" width="6" height="4" fill="#ddd"/><rect x="4" y="4" width="8" height="8" fill="none"/>
    <rect x="4" y="5" width="1" height="6" fill="#999"/><rect x="11" y="5" width="1" height="6" fill="#999"/>
    <rect x="5" y="11" width="6" height="1" fill="#999"/>
    <rect x="7" y="7" width="2" height="2" fill="#ffd700"/>
  </svg>`,
  DIAMANTE: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="5" y="2" width="6" height="2" fill="#00e5ff"/><rect x="3" y="4" width="10" height="2" fill="#00bcd4"/>
    <rect x="2" y="6" width="12" height="4" fill="#00acc1"/><rect x="3" y="10" width="10" height="2" fill="#0097a7"/>
    <rect x="5" y="12" width="6" height="2" fill="#00838f"/><rect x="7" y="14" width="2" height="1" fill="#006064"/>
    <rect x="6" y="4" width="4" height="2" fill="#80deea"/><rect x="5" y="6" width="4" height="2" fill="#4dd0e1"/>
    <rect x="7" y="2" width="2" height="2" fill="#e0f7fa"/>
  </svg>`,
  BRUJULA: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="2" y="2" width="12" height="12" fill="#8B5E3C"/><rect x="3" y="3" width="10" height="10" fill="#d4a96a"/>
    <rect x="7" y="1" width="2" height="2" fill="#e53935"/><rect x="7" y="13" width="2" height="2" fill="#555"/>
    <rect x="1" y="7" width="2" height="2" fill="#555"/><rect x="13" y="7" width="2" height="2" fill="#555"/>
    <rect x="6" y="5" width="4" height="2" fill="#e53935"/><rect x="7" y="7" width="2" height="4" fill="#555"/>
    <rect x="7" y="7" width="2" height="2" fill="#fff"/>
  </svg>`,
  ESTRELLA: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="7" y="1" width="2" height="3" fill="#ffd700"/><rect x="7" y="12" width="2" height="3" fill="#ffd700"/>
    <rect x="1" y="7" width="3" height="2" fill="#ffd700"/><rect x="12" y="7" width="3" height="2" fill="#ffd700"/>
    <rect x="3" y="3" width="2" height="2" fill="#ffd700"/><rect x="11" y="3" width="2" height="2" fill="#ffd700"/>
    <rect x="3" y="11" width="2" height="2" fill="#ffd700"/><rect x="11" y="11" width="2" height="2" fill="#ffd700"/>
    <rect x="5" y="3" width="6" height="10" fill="#ffd700"/><rect x="3" y="5" width="10" height="6" fill="#ffd700"/>
    <rect x="6" y="5" width="4" height="6" fill="#ffe082"/><rect x="5" y="6" width="6" height="4" fill="#ffe082"/>
    <rect x="7" y="7" width="2" height="2" fill="#fff9c4"/>
  </svg>`,
  ESCUDO: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="2" y="1" width="12" height="2" fill="#1565c0"/><rect x="1" y="3" width="14" height="8" fill="#1976d2"/>
    <rect x="2" y="11" width="12" height="2" fill="#1565c0"/><rect x="4" y="13" width="8" height="2" fill="#1565c0"/>
    <rect x="6" y="15" width="4" height="1" fill="#1565c0"/>
    <rect x="3" y="3" width="10" height="8" fill="#1e88e5"/><rect x="5" y="5" width="6" height="4" fill="#ffd700"/>
    <rect x="7" y="4" width="2" height="6" fill="#ffd700"/><rect x="7" y="6" width="2" height="2" fill="#fff"/>
  </svg>`,
  POCION: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="6" y="1" width="4" height="2" fill="#8B5E3C"/><rect x="7" y="3" width="2" height="2" fill="#9c27b0"/>
    <rect x="5" y="5" width="6" height="2" fill="#7b1fa2"/><rect x="3" y="7" width="10" height="6" fill="#7b1fa2"/>
    <rect x="4" y="8" width="8" height="4" fill="#9c27b0"/><rect x="5" y="9" width="4" height="2" fill="#ce93d8"/>
    <rect x="3" y="13" width="10" height="2" fill="#6a1b9a"/><rect x="4" y="6" width="2" height="1" fill="#e1bee7"/>
    <rect x="9" y="8" width="2" height="2" fill="#e1bee7" opacity="0.6"/>
  </svg>`,
};

const getPixelSvgForLogro = (logro: any): string => {
  const name = (logro.condicion || logro.nombre || '').toUpperCase();
  if (name.includes('ANIME') || name.includes('VER') || name.includes('MARATONISTA') || name.includes('COLECCIONISTA')) return PIXEL_ICONS.ANIME;
  if (name.includes('RESENA') || name.includes('RESEÑA') || name.includes('OPINION') || name.includes('CRITICO')) return PIXEL_ICONS.RESENA;
  if (name.includes('COMPLETADO') || name.includes('TROPHY') || name.includes('TROFEO') || name.includes('MAESTRO')) return PIXEL_ICONS.COMPLETADO;
  if (name.includes('PELICULA') || name.includes('MOVIE')) return PIXEL_ICONS.PELICULA;
  if (name.includes('COMUNIDAD') || name.includes('SOCIAL') || name.includes('INFLUENCER') || name.includes('SOCIABLE')) return PIXEL_ICONS.COMUNIDAD;
  if (name.includes('SEGUIDOR') || name.includes('POPULAR') || name.includes('LIKE')) return PIXEL_ICONS.SEGUIDOR;
  if (name.includes('MANGA') || name.includes('LECTOR')) return PIXEL_ICONS.MANGA;
  if (name.includes('DROP') || name.includes('ABANDON') || name.includes('DESERTOR')) return PIXEL_ICONS.ABANDONADO;
  if (name.includes('GENERO') || name.includes('GENEROS') || name.includes('VARIADO')) return PIXEL_ICONS.GENEROS;
  if (name.includes('CUENTA') || name.includes('INICIO') || name.includes('PRIMER')) return PIXEL_ICONS.CUENTA;
  // fallback determinístico por nombre
  const fallbacks = ['ESTRELLA', 'DIAMANTE', 'ESCUDO', 'BRUJULA', 'GUERRERO', 'POCION', 'GUERRERO', 'ESTRELLA'];
  const hash = (logro.nombre || '').split('').reduce((a: number, b: string) => a + b.charCodeAt(0), 0);
  return PIXEL_ICONS[fallbacks[hash % fallbacks.length]];
};

export const PerfilPage: React.FC = () => {
  const { username }              = useParams<{ username: string }>()
  const { usuario: yo, signOut }  = useAuth()
  const usernameLimpio = username?.startsWith('@') ? username.substring(1) : username;
  const [perfil,   setPerfil]     = useState<any>(() => getCached(`/api/usuarios/${usernameLimpio}`))
  const [lista,    setLista]      = useState<any[]>(() => {
    const cachedPerfil = getCached(`/api/usuarios/${usernameLimpio}`)
    if (cachedPerfil) return getCached(`/api/biblioteca/${cachedPerfil.id}`)?.lista ?? []
    return []
  })
  const [columnas, setColumnas]   = useState<any[]>(() => {
    const cachedPerfil = getCached(`/api/usuarios/${usernameLimpio}`)
    if (cachedPerfil) return getCached(`/api/biblioteca/${cachedPerfil.id}/columnas`)?.columnas ?? []
    return []
  })
  const [resenas,  setResenas]    = useState<any[]>(() => {
    const cachedPerfil = getCached(`/api/usuarios/${usernameLimpio}`)
    if (cachedPerfil) return getCached(`/api/resenas/usuario/${cachedPerfil.id}`)?.resenas ?? []
    return []
  })
  const [siguiendo, setSiguiendo] = useState(() => getCached(`/api/usuarios/${usernameLimpio}`)?.esSeguido ?? false)
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as Tab) || 'resenas'
  const setTab = (newTab: Tab) => {
    searchParams.set('tab', newTab)
    if (newTab !== 'listas') {
      searchParams.delete('list')
    }
    setSearchParams(searchParams)
  }
  const [filtro,   setFiltro]     = useState('todos')
  const [errorNotFound, setErrorNotFound] = useState(false)
  const [cargandoResenas, setCargandoResenas] = useState(() => {
    const cachedPerfil = getCached(`/api/usuarios/${usernameLimpio}`)
    if (!cachedPerfil) return true
    const cachedResenas = getCached(`/api/resenas/usuario/${cachedPerfil.id}`)
    return !cachedResenas
  })
  const [cargandoListas, setCargandoListas] = useState(() => {
    const cachedPerfil = getCached(`/api/usuarios/${usernameLimpio}`)
    if (!cachedPerfil) return true
    return !getCached(`/api/biblioteca/${cachedPerfil.id}/columnas`)
  })
  
  const [actividadFeed, setActividadFeed] = useState<any[]>([])
  const [cargandoActividad, setCargandoActividad] = useState(false)

  const [logros, setLogros] = useState<any[]>([])
  const [cargandoLogros, setCargandoLogros] = useState(false)

  // Estados para las listas
  const [_listaSeleccionada, _setListaSeleccionada] = useState<any>(null)

  // Variables derivadas (deben estar antes del useEffect que las usa)
  const esMiPerfil = yo && perfil && yo.id === perfil.id
  const columnasVisibles = esMiPerfil ? columnas : columnas.filter(c => !c.esPrivada)
  const listaPublica = esMiPerfil ? lista : lista.filter(e => {
    if (!e.estados || e.estados.length === 0) return true;
    return e.estados.some((est: string) => columnasVisibles.some(c => c.nombre === est))
  })

  useEffect(() => {
    const listQuery = searchParams.get('list')
    if (!listQuery) {
      _setListaSeleccionada(null)
    } else if (columnasVisibles.length > 0 && !_listaSeleccionada) {
      const found = columnasVisibles.find((c: any) => c.nombre === listQuery)
      if (found) _setListaSeleccionada(found)
    }
  }, [searchParams, columnasVisibles, _listaSeleccionada])

  const listaSeleccionada = _listaSeleccionada
  const setListaSeleccionada = (columna: any | null) => {
    if (columna) {
      searchParams.set('list', columna.nombre)
      setSearchParams(searchParams)
      _setListaSeleccionada(columna)
    } else {
      searchParams.delete('list')
      setSearchParams(searchParams, { replace: true })
      _setListaSeleccionada(null)
    }
  }
  const [showCrearModal, setShowCrearModal] = useState(false)
  const [showEditarModal, setShowEditarModal] = useState(false)
  const [confirmModal, setConfirmModal] = useState<{ animeId: string; listaNombre: string } | null>(null)

  // Búsqueda para añadir anime
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [addingStates, setAddingStates] = useState<Record<string, 'adding' | 'added' | 'error'>>({})
  const searchTimeoutRef = React.useRef<any>(null)

  // Modal followers state
  const [modalAbierto, setModalAbierto] = useState(false)
  const [modalTipo, setModalTipo] = useState<'seguidores' | 'siguiendo'>('seguidores')
  const [modalTitulo, setModalTitulo] = useState('Seguidores')

  const openModal = (tipo: 'seguidores' | 'siguiendo') => {
    if (!perfil) return
    setModalTipo(tipo)
    setModalTitulo(tipo === 'seguidores' ? 'Seguidores' : 'Siguiendo')
    setModalAbierto(true)
  }

  useEffect(() => {
    if (!username) return
    let cancelled = false

    // Reset con caché: al navegar entre perfiles no debe quedar el perfil anterior visible
    const cachedPerfil = getCached(`/api/usuarios/${usernameLimpio}`)
    setPerfil(cachedPerfil)
    setSiguiendo(cachedPerfil?.esSeguido ?? false)
    if (cachedPerfil) {
      setLista(getCached(`/api/biblioteca/${cachedPerfil.id}`)?.lista ?? [])
      setColumnas(getCached(`/api/biblioteca/${cachedPerfil.id}/columnas`)?.columnas ?? [])
      setResenas(getCached(`/api/resenas/usuario/${cachedPerfil.id}`)?.resenas ?? [])
    } else {
      setLista([])
      setColumnas([])
      setResenas([])
    }
    setCargandoResenas(cachedPerfil ? !getCached(`/api/resenas/usuario/${cachedPerfil.id}`) : true)
    setCargandoListas(cachedPerfil ? !getCached(`/api/biblioteca/${cachedPerfil.id}/columnas`) : true)
    setErrorNotFound(false)

    // Fetch perfil; apenas llega renderizamos el header y cargamos el resto en paralelo
    api.get(`/api/usuarios/${usernameLimpio}`)
      .then(({ data: perfilData }) => {
        if (cancelled) return
        setSiguiendo(perfilData.esSeguido ?? false)
        setPerfil(perfilData)

        return Promise.all([
          api.get(`/api/biblioteca/${perfilData.id}`).catch(() => ({ data: { lista: [] } })),
          api.get(`/api/resenas/usuario/${perfilData.id}`).catch(() => ({ data: { resenas: [] } })),
          api.get(`/api/biblioteca/${perfilData.id}/columnas`).catch(() => ({ data: [] }))
        ]).then(([listaRes, resenasRes, columnasRes]) => {
          if (cancelled) return
          setLista(listaRes.data.lista ?? [])
          setResenas(resenasRes.data.resenas ?? [])
          setColumnas(columnasRes.data.columnas ?? [])
          setCargandoResenas(false)
          setCargandoListas(false)
        })
      })
      .catch((err) => {
        console.error("Error loading profile:", err)
        if (!cancelled && !getCached(`/api/usuarios/${usernameLimpio}`)) {
          setErrorNotFound(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [usernameLimpio])

  useEffect(() => {
    if (tab === 'actividad' && usernameLimpio && actividadFeed.length === 0) {
      setCargandoActividad(true)
      api.get(`/api/usuarios/${usernameLimpio}/actividad`)
        .then(res => {
          setActividadFeed(res.data)
        })
        .catch(err => console.error('Error fetching activity', err))
        .finally(() => setCargandoActividad(false))
    }
  }, [tab, usernameLimpio])

  useEffect(() => {
    if (tab === 'medallas' && usernameLimpio && perfil && logros.length === 0) {
      setCargandoLogros(true)
      api.get(`/api/logros/usuario/${perfil.id}`)
        .then(res => {
          setLogros(res.data)
        })
        .catch(err => console.error('Error fetching logros', err))
        .finally(() => setCargandoLogros(false))
    }
  }, [tab, usernameLimpio, perfil])

  const handleToggleLikeActividad = async (id: string, tipo: 'resena'|'publicacion') => {
    try {
      const res = await api.post(`/api/feed/${tipo}/${id}/like`)
      if (res.data.accion) {
        setActividadFeed(prev => prev.map(a => 
          a.id === id 
            ? { ...a, hasLiked: res.data.accion === 'liked', totalLikes: res.data.accion === 'liked' ? a.totalLikes + 1 : a.totalLikes - 1 }
            : a
        ))
      }
    } catch (e) {
      console.error(e)
    }
  }

  const filtrosListas = ['todos', ...columnasVisibles.map(c => c.nombre)]
  
  const listaFiltrada = filtro === 'todos' ? listaPublica : listaPublica.filter((e: any) => e.estados?.includes(filtro))

  const toggleSeguir = async () => {
    if (!perfil) return
    
    // Optimistic Update
    const prevSiguiendo = siguiendo
    setSiguiendo(!prevSiguiendo)
    setPerfil((p: any) => ({
      ...p,
      totalSeguidores: p.totalSeguidores + (prevSiguiendo ? -1 : 1)
    }))

    try {
      await api.post(`/api/usuarios/${perfil.id}/seguir`)
    } catch (error) {
      // Revert if error
      setSiguiendo(prevSiguiendo)
      setPerfil((p: any) => ({
        ...p,
        totalSeguidores: p.totalSeguidores + (prevSiguiendo ? 1 : -1)
      }))
    }
  }

  React.useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      setIsSearching(false)
      return
    }
    setIsSearching(true)
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const { data } = await api.get(`/api/animes?busqueda=${encodeURIComponent(searchQuery)}`)
        setSearchResults(data.animes ? data.animes.slice(0, 20) : [])
      } catch (e) {
        console.error(e)
      } finally {
        setIsSearching(false)
      }
    }, 500)
    return () => clearTimeout(searchTimeoutRef.current)
  }, [searchQuery])

  const handleAgregarAnime = async (anime: any) => {
    if (!listaSeleccionada) return
    
    const key = anime.id || anime.externalId || anime.titulo;
    setAddingStates(prev => ({ ...prev, [key]: 'adding' }))

    // Update optimista
    setLista(prev => {
      const existe = prev.find(e => e.animeId === anime.externalId || e.anime?.externalId === anime.externalId)
      if (existe) {
        if (!existe.estados?.includes(listaSeleccionada.nombre)) {
          return prev.map(e => e.animeId === existe.animeId || e.anime?.externalId === anime.externalId
            ? { ...e, estados: [...(e.estados||[]), listaSeleccionada.nombre] } : e)
        }
        return prev
      }
      return [...prev, {
        animeId: anime.externalId,
        estado: listaSeleccionada.nombre,
        estados: [listaSeleccionada.nombre],
        anime: { ...anime, id: anime.externalId },
        episodiosVistos: 0,
        calificacion: 0
      }]
    })

    try {
      await api.post('/api/biblioteca', { animeId: anime.externalId, estado: listaSeleccionada.nombre, propietarioId: perfil.id, animeInfo: anime })
      setAddingStates(prev => ({ ...prev, [key]: 'added' }))
    } catch (e) {
      console.error(e)
      setAddingStates(prev => ({ ...prev, [key]: 'error' }))
    }
  }

  const eliminarDeLista = async (animeId: string, listaNombre: string) => {
    setLista(prev => prev.map(e => {
      if (e.animeId === animeId || e.anime?.externalId === animeId) {
        return { ...e, estados: e.estados?.filter((s: string) => s !== listaNombre) }
      }
      return e
    }))
    try {
      await api.post(`/api/biblioteca/${animeId}/eliminar`, { propietarioId: perfil.id, listaNombre })
    } catch (e) {
      console.error(e)
    }
  }

  if (errorNotFound) return (
    <Layout>
      <div className={styles.cargando}>
        Usuario {usernameLimpio ? `@${usernameLimpio}` : ''} no encontrado
      </div>
    </Layout>
  )
  // Show skeleton while loading all data (perfil + lista + resenas together)
  if (!perfil) return (
    <Layout>
      <div className={styles.bannerWrap}><div className={styles.bannerDefault} /></div>
      <div className={styles.header}>
        <div className={styles.avatarWrap}>
          <div className={styles.avatarFallback} style={{ background: 'var(--color-surface-2)', animation: 'pulse 1.5s ease-in-out infinite' }} />
        </div>
        <div className={styles.headerInfo} style={{ gap: 8 }}>
          <div style={{ height: 28, width: 220, background: 'var(--color-surface-2)', borderRadius: 6, animation: 'pulse 1.5s ease-in-out infinite' }} />
          <div style={{ height: 16, width: 120, background: 'var(--color-surface-2)', borderRadius: 6, animation: 'pulse 1.5s ease-in-out infinite' }} />
          <div style={{ display: 'flex', gap: 24 }}>
            {[80, 100, 90].map((w, i) => <div key={i} style={{ height: 16, width: w, background: 'var(--color-surface-2)', borderRadius: 6, animation: 'pulse 1.5s ease-in-out infinite' }} />)}
          </div>
        </div>
      </div>
    </Layout>
  )

  return (
    <Layout>
      {/* Banner */}
      <div className={styles.bannerWrap}>
        {perfil.bannerUrl ? (
          <div 
            className={styles.bannerDefault} 
            style={{ 
              background: (perfil.bannerUrl.startsWith('/') || perfil.bannerUrl.startsWith('http')) 
                ? `url('${perfil.bannerUrl}') center 20% / cover no-repeat` 
                : perfil.bannerUrl 
            }} 
          />
        ) : (
          <div className={styles.bannerDefault} />
        )}
      </div>

      {/* Header del perfil */}
      <div className={styles.header}>
        <div className={styles.avatarWrap}>
          {perfil.avatarUrl
            ? <img src={perfil.avatarUrl} alt={perfil.username} className={styles.avatar} />
            : <div className={styles.avatarFallback}>{(perfil.nombreDisplay?.[0] || perfil.username?.[0] || 'U').toUpperCase()}</div>
          }
          {perfil.marcoUrl && (
            <img src={perfil.marcoUrl} alt="Marco" className={styles.marcoOverlay} />
          )}
        </div>

        <div className={styles.headerInfo}>
          <div className={styles.namesRow}>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <h1 className={styles.nombre}>{perfil.nombreDisplay || perfil.username}</h1>
              {esMiPerfil && (
                <Link to="/perfil/editar" className={`${styles.btnAction} ${styles.btnActionOutlined}`} style={{ textDecoration: 'none', padding: '4px 12px', fontSize: '12px', minWidth: 'auto' }}>Editar perfil</Link>
              )}
            </div>
            <p className={styles.username}>@{perfil.username}</p>
          </div>

          <div className={styles.statsRow}>
            <div className={styles.statItem}>
              <strong>{perfil ? (perfil.totalResenas ?? resenas.length) : (cargandoResenas ? '—' : resenas.length)}</strong> reseñas
            </div>
            <div className={`${styles.statItem} ${styles.statClickable}`} onClick={() => openModal('seguidores')}>
              <strong>{perfil ? (perfil.totalSeguidores ?? 0) : '—'}</strong> seguidores
            </div>
            <div className={`${styles.statItem} ${styles.statClickable}`} onClick={() => openModal('siguiendo')}>
              <strong>{perfil ? (perfil.totalSiguiendo ?? 0) : '—'}</strong> siguiendo
            </div>
          </div>

          {perfil.bio && <p className={styles.bio}>{perfil.bio}</p>}

          <div className={styles.actionsRow}>
            {!esMiPerfil && yo && (
              <button
                className={`${styles.btnAction} ${siguiendo ? styles.btnActionOutlined : styles.btnActionSolid}`}
                onClick={toggleSeguir}
              >
                {siguiendo ? 'Siguiendo' : 'Seguir'}
              </button>
            )}
          </div>
        </div>

        {lista.filter((x: any) => x.esFavorito).length > 0 && (
          <div className={styles.favoritosWrap}>
            <h3 className={styles.favoritosTitle}>Favoritos</h3>
            <div className={styles.favoritosList}>
              {lista.filter((x: any) => x.esFavorito).map((f: any) => (
                <Link to={`/anime/${f.anime.externalId}`} key={f.animeId} className={styles.favItemWrap} title={f.anime.titulo}>
                  <div className={styles.favItem}>
                    <img src={f.anime.imagenUrl} alt={f.anime.titulo} />
                  </div>
                  <span className={styles.favItemTitle}>{f.anime.titulo}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        {(['resenas', 'listas', 'actividad', 'medallas'] as Tab[])
          .filter(t => t !== 'actividad' || esMiPerfil)
          .map(t => (
          <button
            key={t}
            className={`${styles.tab} ${tab === t ? styles.tabActiva : ''}`}
            onClick={() => {
              if (tab === t) {
                setListaSeleccionada(null)
              } else {
                setTab(t)
              }
            }}
          >
            {t === 'resenas' ? 'Reseñas' : t === 'listas' ? 'Listas' : t === 'actividad' ? 'Actividad' : 'Logros'}
          </button>
        ))}
      </div>

      <div className={styles.contenido}>

        {/* Reseñas */}
        {tab === 'resenas' && (
          <div className={styles.resenasWrap}>
            {cargandoResenas ? (
              // Skeleton mientras cargan las reseñas
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} style={{
                    background: 'var(--color-surface-2)',
                    borderRadius: 12,
                    height: 120,
                    animation: 'pulse 1.5s ease-in-out infinite',
                    animationDelay: `${i * 0.15}s`
                  }} />
                ))}
              </div>
            ) : resenas.length === 0 ? (
              <div className={styles.vacioWrap}>
                <p className={styles.vacio}>Este usuario no ha escrito reseñas aún.</p>
                {esMiPerfil && (
                  <Link to="/descubrir" className={`${styles.btnAction} ${styles.btnActionOutlined}`} style={{ textDecoration: 'none' }}>
                    Crear una reseña
                  </Link>
                )}
              </div>
            ) : (
              resenas.map((r: any) => (
                <ResenaCard
                  key={r.id}
                  resena={r}
                  onDeleted={(id) => setResenas(prev => prev.filter(x => x.id !== id))}
                />
              ))
            )}
          </div>
        )}

        {/* Listas */}
        {tab === 'listas' && (
          <div className={styles.listaWrap}>
            {/* Si no hay lista seleccionada, mostramos las carpetas */}
            {!listaSeleccionada ? (
              <>
                {/* Header de Listas */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                  <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Tus Listas</h2>
                  {esMiPerfil && (
                    <button 
                      onClick={() => setShowCrearModal(true)}
                      className={styles.btnPrimarioPequeño}
                    >
                      Añadir Lista
                    </button>
                  )}
                </div>

                <div className={styles.folderGrid}>
                  {cargandoListas ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className={styles.folderCard} style={{ minHeight: 150, cursor: 'default', pointerEvents: 'none', animation: 'pulse 1.5s ease-in-out infinite', animationDelay: `${i * 0.15}s` }} />
                    ))
                  ) : columnasVisibles.length === 0 ? (
                    <div className={styles.vacioWrap} style={{ gridColumn: '1 / -1' }}>
                      <p className={styles.vacio}>Aún no hay listas creadas.</p>
                    </div>
                  ) : (
                    columnasVisibles.map((col: any) => {
                      const animesEnColumna = listaPublica.filter((e: any) => e.estados?.includes(col.nombre))
                      
                      let Icon = Folder
                      let iconColor = 'var(--color-texto-muted)'
                      const nombreLower = col.nombre.toLowerCase()
                      if (nombreLower.includes('favorito') || nombreLower.includes('me gusta')) { Icon = Heart; iconColor = '#ff4757'; }
                      else if (nombreLower.includes('por ver') || nombreLower.includes('plan to watch')) { Icon = Clock; iconColor = '#ffa502'; }
                      else if (nombreLower.includes('viendo') || nombreLower.includes('watching')) { Icon = Eye; iconColor = '#2ed573'; }
                      else if (nombreLower.includes('terminado') || nombreLower.includes('completed')) { Icon = CheckSquare; iconColor = '#1e90ff'; }
                      
                      return (
                        <div 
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

                {/* Modal para crear lista */}
                {showCrearModal && (
                  <CrearListaModal 
                    onClose={() => setShowCrearModal(false)}
                    userId={yo?.id}
                    onCrear={async (datos: { nombre: string; descripcion?: string; imagenUrl?: string }) => {
                      await api.post('/api/biblioteca/columnas', {
                        nombre: datos.nombre,
                        descripcion: datos.descripcion,
                        imagenUrl: datos.imagenUrl
                      })
                      const { data } = await api.get(`/api/biblioteca/${perfil.id}/columnas`)
                      setColumnas(data.columnas)
                      setShowCrearModal(false)
                    }}
                  />
                )}
              </>
            ) : (
              // Vista interna de una lista seleccionada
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
                          onClick={() => setListaSeleccionada(null)}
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
                    <button
                      onClick={() => setShowSearch(true)}
                      className={styles.btnPrimarioPequeño}
                      style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                    >
                      Añadir Contenido
                    </button>
                  )}
                </div>

                <div className={styles.listaGrid}>
                  {listaPublica.filter((e: any) => e.estados?.includes(listaSeleccionada.nombre)).length === 0 ? (
                    <div className={styles.vacioWrap} style={{ gridColumn: '1 / -1' }}>
                      <p className={styles.vacio}>No hay contenido en esta lista.</p>
                    </div>
                  ) : (
                    listaPublica.filter((e: any) => e.estados?.includes(listaSeleccionada.nombre)).map((entrada: any) => {
                      const resena = resenas.find(r => r.anime?.externalId === entrada.anime?.externalId || r.animeId === entrada.animeId)
                      const tipoLabel = tipoAnimeLabel(entrada.anime?.tipo || '')
                      return (
                        <div key={entrada.animeId} className={styles.listRow}
                          style={{ flexDirection: 'column', gap: '4px', padding: '8px', cursor: 'pointer' }}
                          onClick={() => window.location.href = `/anime/${entrada.anime?.externalId}`}
                        >
                          <div style={{ width: '100%' }}>
                            <AnimeCard
                              externalId={entrada.anime?.externalId}
                              titulo={entrada.anime?.titulo}
                              imagenUrl={entrada.anime?.imagenUrl}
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
                              {Number(entrada.anime?.calificacionPromedio) > 0 ? Number(entrada.anime.calificacionPromedio).toFixed(1) : '—'}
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

              </div>
            )}
          </div>
        )}

        {/* Actividad */}
        {tab === 'actividad' && (
          <div className={styles.feedActividad} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {cargandoActividad ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} style={{ height: 120, background: 'var(--color-surface-2)', borderRadius: 12, animation: 'pulse 1.5s infinite' }} />
              ))
            ) : actividadFeed.length === 0 ? (
              <div className={styles.vacioWrap}>
                <p className={styles.vacio}>Aún no hay actividad reciente.</p>
              </div>
            ) : (
              actividadFeed.map((entrada: any) => (
                <PublicacionCard 
                  key={`${entrada.tipo}-${entrada.id}`} 
                  publicacion={{
                    ...entrada,
                    usuario: {
                      id: entrada.actorId,
                      username: entrada.actorUsername,
                      nombreDisplay: entrada.actorNombre,
                      avatarUrl: entrada.actorAvatar,
                      marcoUrl: entrada.actorMarco,
                    },
                    resena: entrada.tipo === 'resena' ? {
                      anime: {
                        titulo: entrada.animeTitulo,
                        externalId: entrada.externalId,
                        imagenUrl: entrada.animeImagen,
                      },
                      calificacion: entrada.calificacion,
                    } : null
                  }}
                  onComentado={() => {}}
                  onVotar={() => {}}
                />
              ))
            )}
          </div>
        )}

        {/* Medallas */}
        {tab === 'medallas' && (
          <div style={{ width: '100%' }}>
            {cargandoLogros ? (
              <div className={styles.logroGrid}>
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className={styles.logroCardSkeleton} />
                ))}
              </div>
            ) : (
              <>
                {/* Contador */}
                <div className={styles.logroHeader}>
                  <span className={styles.logroContador}>
                    <span className={styles.logroContadorNum}>
                      {logros.filter((l: any) => l.desbloqueado).length}
                    </span>
                    &nbsp;/&nbsp;{logros.length} logros desbloqueados
                  </span>
                  <div className={styles.logroBarraWrap}>
                    <div
                      className={styles.logroBarra}
                      style={{ width: `${logros.length > 0 ? Math.round((logros.filter((l: any) => l.desbloqueado).length / logros.length) * 100) : 0}%` }}
                    />
                  </div>
                </div>

                <div className={styles.logroGrid}>
                  {[...logros]
                    .sort((a: any, b: any) => {
                      // «Primera Opinión» siempre en posición 3 (índice 2)
                      const isPO = (l: any) =>
                        (l.nombre || '').toLowerCase().includes('primera') &&
                        (l.nombre || '').toLowerCase().includes('opinion' );
                      if (isPO(a) && !isPO(b)) return 0; // se ajusta abajo
                      return 0;
                    })
                    .reduce((acc: any[], logro: any) => {
                      const isPO = (l: any) =>
                        (l.nombre || '').toLowerCase().includes('primera') &&
                        ((l.nombre || '').toLowerCase().includes('opinion') || (l.nombre || '').toLowerCase().includes('opini'));
                      if (isPO(logro)) {
                        acc.splice(2, 0, logro); // inserta en pos. 2 (3ª)
                      } else {
                        acc.push(logro);
                      }
                      return acc;
                    }, [])
                    .map((logro: any) => {
                    const desbloqueado = logro.desbloqueado;
                    const svgIcon = getPixelSvgForLogro(logro);

                    return (
                      <div
                        key={logro.id}
                        title={desbloqueado ? `${logro.nombre}: ${logro.descripcion}` : '???'}
                        className={`${styles.logroCard} ${desbloqueado ? styles.logroCardDesbloqueado : styles.logroCardBloqueado}`}
                      >
                        {/* Marco pixel-art del ícono */}
                        <div className={`${styles.logroIconoWrap} ${desbloqueado ? styles.logroIconoDesbloqueado : styles.logroIconoBloqueado}`}>
                          {desbloqueado ? (
                            (logro.imagenUrl && (logro.imagenUrl.startsWith('http') || logro.imagenUrl.startsWith('/')))
                              ? <img src={logro.imagenUrl} alt={logro.nombre} className={styles.logroImg} />
                              : <span className={styles.logroSvg} dangerouslySetInnerHTML={{ __html: svgIcon }} />
                          ) : (
                            <span className={styles.logroInterrogacion}>?</span>
                          )}
                        </div>

                        {/* Texto */}
                        <div className={styles.logroTextoWrap}>
                          <div className={`${styles.logroTitulo} ${desbloqueado ? styles.logroTituloDesbloqueado : styles.logroTituloBloqueado}`}>
                            {desbloqueado ? logro.nombre : '???'}
                          </div>
                          <div className={styles.logroDesc}>
                            {desbloqueado ? logro.descripcion : 'Logro bloqueado'}
                          </div>
                        </div>

                        {/* Brillo animado solo si desbloqueado */}
                        {desbloqueado && <div className={styles.logroShine} />}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <FollowListModal
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        usuarioId={perfil.id}
        tipo={modalTipo}
        titulo={modalTitulo}
      />
      {/* Modal de Búsqueda Flotante */}
      {showSearch && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)', zIndex: 9999,
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '10vh'
        }} onClick={() => setShowSearch(false)}>
          <div style={{
            background: '#121212', padding: '24px', borderRadius: '8px',
            width: '90%', maxWidth: '500px', border: '1px solid var(--color-borde)',
            display: 'flex', flexDirection: 'column', gap: '16px'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Buscar Contenido</h3>
              <button onClick={() => setShowSearch(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>✕</button>
            </div>
            <input
              autoFocus
              placeholder="Escribe el nombre..."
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
                  const yaEsta = listaSeleccionada ? lista.some(e => 
                    (e.animeId === (anime.externalId || anime.id) || e.anime?.externalId === (anime.externalId || anime.id)) &&
                    e.estados?.includes(listaSeleccionada.nombre)
                  ) : false;

                  return (
                  <div 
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
                      onError={(e) => { e.currentTarget.src = 'https://placehold.co/40x56/1e2023/5c6066?text=?' }}
                    />
                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h4 style={{ fontSize: '0.9rem', margin: 0 }}>{anime.titulo || anime.title?.romaji}</h4>
                        {anime.tipo === 'MANGA' || anime.tipo === 'NOVEL' ? (
                          <span style={{ fontSize: '0.6rem', padding: '2px 6px', background: 'var(--color-primario)', borderRadius: '4px', fontWeight: 'bold' }}>
                            {anime.tipo === 'MANGA' ? 'Manga' : 'Novela'}
                          </span>
                        ) : null}
                      </div>
                      {addingStates[anime.id || anime.externalId || anime.titulo] === 'adding' ? (
                        <span style={{ color: '#b0b3b8', fontSize: '0.8rem' }}>Añadiendo...</span>
                      ) : addingStates[anime.id || anime.externalId || anime.titulo] === 'error' ? (
                        <span style={{ color: '#e74c3c', fontSize: '0.8rem', fontWeight: 'bold' }}>Error</span>
                      ) : yaEsta ? (
                        <span style={{ color: 'var(--color-texto-muted)', fontSize: '0.8rem', fontWeight: 'bold' }}>En lista</span>
                      ) : (
                        <span style={{ color: 'var(--color-acento)', fontSize: '0.8rem', fontWeight: 'bold' }}>+ Añadir</span>
                      )}
                  </div>
                )})
              ) : searchQuery ? (
                <p style={{ color: 'var(--color-texto-muted)', textAlign: 'center' }}>No se encontraron resultados</p>
              ) : null}
            </div>
          </div>
        </div>
      )}
      
      {/* Modal para editar lista */}
      {showEditarModal && listaSeleccionada && (
        <EditarListaModal
          lista={listaSeleccionada}
          onClose={() => setShowEditarModal(false)}
          userId={yo?.id}
          onEditar={async (columnaId, datos) => {
            await api.put(`/api/biblioteca/columnas/${columnaId}`, {
              nombre: datos.nombre,
              descripcion: datos.descripcion,
              esPrivada: datos.esPrivada,
              imagenUrl: datos.imagenUrl,
              propietarioId: perfil.id,
            })
            
            // Actualizar vista local sin recargar
            setColumnas(prev => prev.map(c => c.id === columnaId ? { ...c, ...datos } : c))
            setListaSeleccionada((prev: any) => ({ ...prev, ...datos }))
            // Refrescar columnas
            const { data } = await api.get(`/api/biblioteca/${perfil.id}/columnas`)
            setColumnas(data.columnas || data)
            
            setShowEditarModal(false)
          }}
        />
      )}
      {/* Modal de confirmación para eliminar anime */}
      {confirmModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', zIndex: 10000,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '16px'
        }} onClick={() => setConfirmModal(null)}>
          <div style={{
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
                onClick={() => setConfirmModal(null)}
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
                  if (confirmModal) {
                    eliminarDeLista(confirmModal.animeId, confirmModal.listaNombre)
                    setConfirmModal(null)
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
