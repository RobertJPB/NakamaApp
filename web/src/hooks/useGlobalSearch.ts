import { useState, useEffect } from 'react'
import { sharedApi } from '../components/shared/api'

export interface SearchAnimeResult {
  id?: string
  externalId?: string
  imagenUrl?: string
  titulo?: string
  temporadaAnio?: string
  estadoEmision?: string
  anio?: number
  tipo?: string
}

export interface SearchUsuarioResult {
  id: string
  username: string
  avatarUrl?: string
  nombreDisplay?: string
  _count?: { seguidores?: number }
}

export interface SearchEstrenoResult {
  mal_id?: string
  title?: string
  images?: { webp?: { image_url?: string } }
  aired?: { string?: string }
}

interface GlobalSearchResult {
  animes: SearchAnimeResult[]
  usuarios: SearchUsuarioResult[]
  estrenos: SearchEstrenoResult[]
  buscando: boolean
}

async function fetchEstrenos(q: string): Promise<SearchEstrenoResult[]> {
  try {
    const res = await fetch(
      `https://api.jikan.moe/v4/anime?status=upcoming&q=${encodeURIComponent(q)}&limit=3`
    )
    const json = await res.json()
    return Array.isArray(json.data) ? json.data : []
  } catch {
    return []
  }
}

export function useGlobalSearch(busqueda: string): GlobalSearchResult {
  const [animes, setAnimes] = useState<SearchAnimeResult[]>([])
  const [usuarios, setUsuarios] = useState<SearchUsuarioResult[]>([])
  const [estrenos, setEstrenos] = useState<SearchEstrenoResult[]>([])
  const [buscando, setBuscando] = useState(false)

  useEffect(() => {
    if (busqueda.trim().length < 2) {
      setAnimes([])
      setUsuarios([])
      setEstrenos([])
      return
    }

    const timer = setTimeout(async () => {
      setBuscando(true)
      try {
        const [animesResp, usuariosResp, estrenosData] = await Promise.all([
          sharedApi.buscarAnimes(busqueda).catch(() => ({ data: [] })),
          sharedApi.buscarUsuarios(busqueda).catch(() => ({ data: [] })),
          fetchEstrenos(busqueda),
        ])
        setAnimes(
          Array.isArray(animesResp.data)
            ? animesResp.data
            : ((animesResp.data as { animes?: SearchAnimeResult[] }).animes ?? [])
        )
        setUsuarios(Array.isArray(usuariosResp.data) ? usuariosResp.data : [])
        setEstrenos(estrenosData)
      } finally {
        setBuscando(false)
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [busqueda])

  return { animes, usuarios, estrenos, buscando }
}
