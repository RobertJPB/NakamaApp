import React, { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { Layout } from '../../../components/shared/Layout'
import { searchApi } from '../api'
import { tipoAnimeLabel } from '../../../lib/animeLabels'
import styles from './SearchPage.module.css'

type Tab = 'todo' | 'animes' | 'usuarios' | 'resenas' | 'comunidades' | 'listas'

const TAB_LABELS: Record<Tab, string> = {
  todo:        'Todo',
  animes:      'Animes',
  usuarios:    'Usuarios',
  resenas:     'Reseñas',
  comunidades: 'Comunidades',
  listas:      'Listas',
}

interface AnimeResultado {
  externalId: string
  titulo: string
  tituloRomaji?: string
  tituloJapones?: string
  imagenUrl?: string
  tipo?: string
  anio?: number
  episodios?: number
  estadoEmision?: string
  calificacionPromedio?: number | string
}
interface UsuarioResultado { id: string, username: string, nombreDisplay?: string, avatarUrl?: string, _count?: { seguidores?: number } }
interface ResenaResultado { id: string, contenido: string, calificacion: number, usuario?: { username: string }, anime?: { externalId: string, titulo: string, imagenUrl?: string } }
interface ComunidadResultado { id: string, nombre: string, descripcion?: string, _count?: { miembros: number } }
interface ListaResultado { id: string, titulo: string, descripcion?: string, usuario?: { username: string } }

// Límite de filas por tipo en la vista "Todo"
const LIMITE_TODO: Record<Exclude<Tab, 'todo'>, number> = { animes: 6, usuarios: 4, resenas: 3, comunidades: 3, listas: 3 }

const titulosAlternativos = (a: AnimeResultado) => {
  const vistos = new Set([a.titulo.toLowerCase()])
  return [a.tituloRomaji, a.tituloJapones].filter((t): t is string => {
    if (!t || vistos.has(t.toLowerCase())) return false
    vistos.add(t.toLowerCase())
    return true
  })
}

export const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const q = searchParams.get('q') || ''
  const [tab, setTab] = useState<Tab>('todo')

  const query = encodeURIComponent(q)
  const isSearchValid = q.trim().length >= 2

  const queries = useQueries({
    queries: [
      {
        queryKey: ['search-animes', query],
        queryFn: async () => {
          const res = await searchApi.animes(query).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : (res.data.animes ?? [])
        },
        enabled: isSearchValid,
      },
      {
        queryKey: ['search-usuarios', query],
        queryFn: async () => {
          const res = await searchApi.usuarios(query).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : []
        },
        enabled: isSearchValid,
      },
      {
        queryKey: ['search-resenas', query],
        queryFn: async () => {
          const res = await searchApi.resenas(query).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : []
        },
        enabled: isSearchValid,
      },
      {
        queryKey: ['search-comunidades', query],
        queryFn: async () => {
          const res = await searchApi.comunidades(query).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : []
        },
        enabled: isSearchValid,
      },
      {
        queryKey: ['search-colecciones', query],
        queryFn: async () => {
          const res = await searchApi.colecciones(query).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : []
        },
        enabled: isSearchValid,
      },
    ]
  })

  const cargando = isSearchValid && queries.some(r => r.isLoading)

  const resultados = {
    animes: (queries[0].data ?? []) as AnimeResultado[],
    usuarios: (queries[1].data ?? []) as UsuarioResultado[],
    resenas: (queries[2].data ?? []) as ResenaResultado[],
    comunidades: (queries[3].data ?? []) as ComunidadResultado[],
    listas: (queries[4].data ?? []) as ListaResultado[],
  }
  const total = Object.values(resultados).reduce((n, l) => n + l.length, 0)
  const contador = (t: Tab) => (t === 'todo' ? total : resultados[t].length)

  const vacio = (mensaje: string) => <p className={styles.emptyState}>{mensaje}</p>

  const filasAnimes = (lista: AnimeResultado[]) => (
    <ul className={styles.lista}>
      {lista.map(anime => {
        const alternativos = titulosAlternativos(anime)
        const etiquetas = [
          tipoAnimeLabel(anime.tipo),
          anime.episodios ? `${anime.episodios} ${anime.episodios === 1 ? 'episodio' : 'episodios'}` : '',
          anime.estadoEmision ?? '',
        ].filter(Boolean)
        const nota = Number(anime.calificacionPromedio)
        return (
          <li key={anime.externalId}>
            <Link to={`/anime/${anime.externalId}`} className={styles.fila}>
              <img
                src={anime.imagenUrl ?? '/hero-kimetsu.jpg'}
                alt=""
                className={styles.poster}
                loading="lazy"
                decoding="async"
              />
              <div className={styles.filaInfo}>
                <h3 className={styles.filaTitulo}>
                  {anime.titulo}
                  {anime.anio ? <span className={styles.anio}>{anime.anio}</span> : null}
                </h3>
                {alternativos.length > 0 && (
                  <p className={styles.alternativos}><span>Otros títulos:</span> {alternativos.join(', ')}</p>
                )}
                {(etiquetas.length > 0 || nota > 0) && (
                  <div className={styles.etiquetas}>
                    {etiquetas.map(e => <span key={e} className={styles.etiqueta}>{e}</span>)}
                    {nota > 0 && <span className={styles.nota}>★ {nota.toFixed(1)}</span>}
                  </div>
                )}
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )

  const filasUsuarios = (lista: UsuarioResultado[]) => (
    <ul className={styles.lista}>
      {lista.map(user => (
        <li key={user.id}>
          <Link to={`/perfil/${user.username}`} className={styles.fila}>
            {user.avatarUrl
              ? <img src={user.avatarUrl} alt="" className={styles.avatar} loading="lazy" />
              : <span className={styles.avatarFallback}>{(user.nombreDisplay?.[0] || user.username[0]).toUpperCase()}</span>}
            <div className={styles.filaInfo}>
              <h3 className={styles.filaTitulo}>{user.nombreDisplay || user.username}</h3>
              <p className={styles.meta}>
                @{user.username}
                {user._count?.seguidores !== undefined && ` · ${user._count.seguidores} ${user._count.seguidores === 1 ? 'seguidor' : 'seguidores'}`}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )

  const filasResenas = (lista: ResenaResultado[]) => (
    <ul className={styles.lista}>
      {lista.map(resena => (
        <li key={resena.id}>
          <Link to={`/anime/${resena.anime?.externalId}#resenas`} className={styles.fila}>
            {resena.anime?.imagenUrl && <img src={resena.anime.imagenUrl} alt="" className={styles.poster} loading="lazy" />}
            <div className={styles.filaInfo}>
              <h3 className={styles.filaTitulo}>{resena.anime?.titulo}</h3>
              <p className={styles.meta}>
                Reseña de <strong>{resena.usuario?.username}</strong>
                <span className={styles.nota}> ★ {resena.calificacion}</span>
              </p>
              <p className={styles.descripcion}>{resena.contenido}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )

  const filasComunidades = (lista: ComunidadResultado[]) => (
    <ul className={styles.lista}>
      {lista.map(com => (
        <li key={com.id}>
          <Link to={`/comunidades/${com.id}`} className={styles.fila}>
            <div className={styles.filaInfo}>
              <h3 className={styles.filaTitulo}>{com.nombre}</h3>
              {com.descripcion && <p className={styles.descripcion}>{com.descripcion}</p>}
              <p className={styles.meta}>{com._count?.miembros ?? 0} {com._count?.miembros === 1 ? 'miembro' : 'miembros'}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )

  const filasListas = (lista: ListaResultado[]) => (
    <ul className={styles.lista}>
      {lista.map(l => (
        <li key={l.id}>
          <Link to={`/listas/${l.id}`} className={styles.fila}>
            <div className={styles.filaInfo}>
              <h3 className={styles.filaTitulo}>{l.titulo}</h3>
              {l.descripcion && <p className={styles.descripcion}>{l.descripcion}</p>}
              {l.usuario?.username && <p className={styles.meta}>Por <strong>{l.usuario.username}</strong></p>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )

  const renderTipo = (t: Exclude<Tab, 'todo'>, limite?: number) => {
    switch (t) {
      case 'animes':      return filasAnimes(resultados.animes.slice(0, limite))
      case 'usuarios':    return filasUsuarios(resultados.usuarios.slice(0, limite))
      case 'resenas':     return filasResenas(resultados.resenas.slice(0, limite))
      case 'comunidades': return filasComunidades(resultados.comunidades.slice(0, limite))
      case 'listas':      return filasListas(resultados.listas.slice(0, limite))
    }
  }

  const renderContenido = () => {
    if (!isSearchValid) return vacio('Escribe al menos 2 caracteres para buscar.')
    if (cargando) return <p className={styles.loading}>Buscando…</p>
    if (tab !== 'todo') {
      return resultados[tab].length > 0 ? renderTipo(tab) : vacio(`No hay ${TAB_LABELS[tab].toLowerCase()} que coincidan con tu búsqueda.`)
    }
    if (total === 0) return vacio('No se encontraron resultados para tu búsqueda.')
    return (Object.keys(LIMITE_TODO) as Exclude<Tab, 'todo'>[])
      .filter(t => resultados[t].length > 0)
      .map(t => (
        <section key={t} className={styles.seccion}>
          <div className={styles.seccionHeader}>
            <h2 className={styles.seccionTitulo}>{TAB_LABELS[t]}</h2>
            {resultados[t].length > LIMITE_TODO[t] && (
              <button className={styles.verTodos} onClick={() => setTab(t)}>Ver los {resultados[t].length}</button>
            )}
          </div>
          {renderTipo(t, LIMITE_TODO[t])}
        </section>
      ))
  }

  return (
    <Layout>
      <div className={styles.wrap}>
        <div className={styles.resultados}>
          <h1 className={styles.titulo}>
            {isSearchValid ? <>Resultados para <span>“{q}”</span></> : 'Buscar'}
          </h1>
          {renderContenido()}
        </div>

        <aside className={styles.filtros} aria-label="Tipo de resultado">
          <h2 className={styles.filtrosTitulo}>Mostrar resultados de</h2>
          <nav className={styles.filtrosLista}>
            {(Object.keys(TAB_LABELS) as Tab[]).map(t => (
              <button
                key={t}
                className={`${styles.filtro} ${tab === t ? styles.filtroActivo : ''}`}
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
              >
                {TAB_LABELS[t]}
                {isSearchValid && !cargando && <span className={styles.filtroCount}>{contador(t)}</span>}
              </button>
            ))}
          </nav>
        </aside>
      </div>
    </Layout>
  )
}
