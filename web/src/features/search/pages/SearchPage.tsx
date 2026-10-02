import React, { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { Layout } from '../../../components/shared/Layout'
import { api } from '../../../lib/axios'
import { Search, Tv, User, MessageSquare, Users, Library } from 'lucide-react'
import styles from './SearchPage.module.css'

// Reutilizamos componentes donde sea posible. Si no los tenemos importados aquí, crearemos unas vistas sencillas o importaremos los reales.
import { AnimeCard } from '../../../components/ui/AnimeCard'

type Tab = 'todo' | 'animes' | 'usuarios' | 'resenas' | 'comunidades' | 'listas'

const TAB_CONFIG: Record<Tab, { label: string; icon: React.ReactNode }> = {
  todo:        { label: 'Todo',        icon: <Search size={14} /> },
  animes:      { label: 'Contenido',   icon: <Tv size={14} /> },
  usuarios:    { label: 'Usuarios',    icon: <User size={14} /> },
  resenas:     { label: 'Reseñas',     icon: <MessageSquare size={14} /> },
  comunidades: { label: 'Comunidades', icon: <Users size={14} /> },
  listas:      { label: 'Listas',      icon: <Library size={14} /> },
}

export const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const q = searchParams.get('q') || ''
  const navigate = useNavigate()

  const [tab, setTab] = useState<Tab>('todo')
  
  const query = encodeURIComponent(q)
  const isSearchValid = q.length >= 2

  const queries = useQueries({
    queries: [
      {
        queryKey: ['search-animes', query],
        queryFn: async () => {
          const res = await api.get(`/api/animes?busqueda=${query}&limit=20`).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : (res.data.animes ?? [])
        },
        enabled: isSearchValid,
      },
      {
        queryKey: ['search-usuarios', query],
        queryFn: async () => {
          const res = await api.get(`/api/usuarios/buscar?q=${query}`).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : []
        },
        enabled: isSearchValid,
      },
      {
        queryKey: ['search-resenas', query],
        queryFn: async () => {
          const res = await api.get(`/api/resenas/buscar?q=${query}`).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : []
        },
        enabled: isSearchValid,
      },
      {
        queryKey: ['search-comunidades', query],
        queryFn: async () => {
          const res = await api.get(`/api/comunidades/buscar?q=${query}`).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : []
        },
        enabled: isSearchValid,
      },
      {
        queryKey: ['search-colecciones', query],
        queryFn: async () => {
          const res = await api.get(`/api/colecciones/buscar?q=${query}`).catch(() => ({ data: [] }))
          return Array.isArray(res.data) ? res.data : []
        },
        enabled: isSearchValid,
      },
    ]
  })

  const cargando = isSearchValid && queries.some(q => q.isLoading)
  
  const resultados = {
    animes: queries[0].data ?? [],
    usuarios: queries[1].data ?? [],
    resenas: queries[2].data ?? [],
    comunidades: queries[3].data ?? [],
    listas: queries[4].data ?? [],
  }

  const renderEmpty = (mensaje = 'No se encontraron resultados') => (
    <div className={styles.emptyState}>{mensaje}</div>
  )

  const renderAnimes = (limit?: number) => {
    const list = limit ? resultados.animes.slice(0, limit) : resultados.animes
    if (list.length === 0) return renderEmpty('No se encontraron animes')
    return (
      <div className={styles.animeGrid}>
        {list.map((anime: { externalId: string, titulo: string, imagenUrl: string, tipo?: string, anio?: number, calificacionPromedio?: number }) => (
          <AnimeCard 
            key={anime.externalId} 
            externalId={anime.externalId}
            titulo={anime.titulo}
            imagenUrl={anime.imagenUrl}
            tipo={anime.tipo}
            anio={anime.anio}
            calificacion={anime.calificacionPromedio}
            onClick={() => navigate(`/anime/${anime.externalId}`)}
          />
        ))}
      </div>
    )
  }

  const renderUsuarios = (limit?: number) => {
    const list = limit ? resultados.usuarios.slice(0, limit) : resultados.usuarios
    if (list.length === 0) return renderEmpty('No se encontraron usuarios')
    return (
      <div className={styles.listContainer}>
        {list.map((user: { id: string, username: string, nombreDisplay?: string, avatarUrl?: string }) => (
          <div role="button" tabIndex={0} key={user.id} className={styles.userRow} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => navigate(`/perfil/${user.username}`)}>
            <div className={styles.avatarWrap}>
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.username} className={styles.userAvatar} />
              ) : (
                <div className={styles.userAvatarFallback}>{user.nombreDisplay?.[0] || user.username[0]}</div>
              )}
              <span className={styles.tipoCorner}><User size={10} /></span>
            </div>
            <div className={styles.userInfo}>
              <div className={styles.userName}>{user.nombreDisplay || user.username}</div>
              <div className={styles.userHandle}>@{user.username}</div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const renderResenas = (limit?: number) => {
    const list = limit ? resultados.resenas.slice(0, limit) : resultados.resenas
    if (list.length === 0) return renderEmpty('No se encontraron reseñas')
    return (
      <div className={styles.listContainer}>
        {list.map((resena: { id: string, contenido: string, calificacion: number, usuario?: { username: string }, anime?: { externalId: string, titulo: string } }) => (
          <div role="button" tabIndex={0} key={resena.id} className={`${styles.resenaCard} ${styles.rowCard}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => navigate(`/anime/${resena.anime?.externalId}`)}>
            <div className={styles.tipoBadge}><MessageSquare size={15} /></div>
            <div className={styles.cardBody}>
              <div className={styles.resenaHeader}>
                <span>{resena.usuario?.username} sobre <strong>{resena.anime?.titulo}</strong></span>
                <span style={{ color: 'var(--color-acento)' }}>★ {resena.calificacion}</span>
              </div>
              <p className={styles.resenaContent}>{resena.contenido}</p>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const renderComunidades = (limit?: number) => {
    const list = limit ? resultados.comunidades.slice(0, limit) : resultados.comunidades
    if (list.length === 0) return renderEmpty('No se encontraron comunidades')
    return (
      <div className={styles.listContainer}>
        {list.map((com: { id: string, nombre: string, descripcion?: string, _count?: { miembros: number } }) => (
          <div role="button" tabIndex={0} key={com.id} className={`${styles.comunidadCard} ${styles.rowCard}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => navigate(`/comunidades/${com.id}`)}>
            <div className={styles.tipoBadge}><Users size={15} /></div>
            <div className={styles.cardBody}>
              <div className={styles.comName}>{com.nombre}</div>
              <div className={styles.comDesc}>{com.descripcion}</div>
              <div className={styles.comMeta}>{com._count?.miembros ?? 0} miembros</div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const renderListas = (limit?: number) => {
    const list = limit ? resultados.listas.slice(0, limit) : resultados.listas
    if (list.length === 0) return renderEmpty('No se encontraron listas')
    return (
      <div className={styles.listContainer}>
        {list.map((lista: { id: string, titulo: string, descripcion?: string, usuario?: { username: string } }) => (
          <div role="button" tabIndex={0} key={lista.id} className={`${styles.comunidadCard} ${styles.rowCard}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => navigate(`/listas/${lista.id}`)}>
            <div className={styles.tipoBadge}><Library size={15} /></div>
            <div className={styles.cardBody}>
              <div className={styles.comName}>{lista.titulo}</div>
              <div className={styles.comDesc}>{lista.descripcion}</div>
              <div className={styles.comMeta}>Por {lista.usuario?.username}</div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const renderTodo = () => {
    const totalResults = resultados.animes.length + resultados.usuarios.length + 
                         resultados.resenas.length + resultados.comunidades.length + 
                         resultados.listas.length

    if (totalResults === 0) {
      return renderEmpty('No se encontraron resultados para tu búsqueda')
    }

    return (
      <div className={styles.todoContainer}>
        {resultados.animes.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3><Tv size={16} /> Animes</h3>
            </div>
            {renderAnimes()}
          </section>
        )}

        {resultados.usuarios.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3><User size={16} /> Usuarios</h3>
              {resultados.usuarios.length > 4 && <button onClick={() => setTab('usuarios')}>Ver más</button>}
            </div>
            {renderUsuarios(4)}
          </section>
        )}

        {resultados.resenas.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3><MessageSquare size={16} /> Reseñas</h3>
              {resultados.resenas.length > 3 && <button onClick={() => setTab('resenas')}>Ver más</button>}
            </div>
            {renderResenas(3)}
          </section>
        )}

        {resultados.comunidades.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3><Users size={16} /> Comunidades</h3>
              {resultados.comunidades.length > 3 && <button onClick={() => setTab('comunidades')}>Ver más</button>}
            </div>
            {renderComunidades(3)}
          </section>
        )}

        {resultados.listas.length > 0 && (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h3><Library size={16} /> Listas</h3>
              {resultados.listas.length > 3 && <button onClick={() => setTab('listas')}>Ver más</button>}
            </div>
            {renderListas(3)}
          </section>
        )}
      </div>
    )
  }

  return (
    <Layout>
      <div className={styles.wrap}>
        <div className={styles.header}>
          <h1 className={styles.titulo}>Resultados para "{q}"</h1>
        </div>

        <div className={styles.toggles}>
          {(Object.entries(TAB_CONFIG) as [Tab, { label: string, icon: React.ReactNode }][]).map(([key, c]) => (
            <button
              key={key}
              className={`${styles.toggle} ${tab === key ? styles.toggleActivo : ''}`}
              onClick={() => setTab(key)}
            >
              <span className={styles.tabIcon}>{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>

        {cargando ? (
          <div className={styles.loading}>Buscando...</div>
        ) : !isSearchValid ? (
          <div className={styles.emptyState}>Ingresa al menos 2 caracteres para buscar.</div>
        ) : (
          <div className={styles.content}>
            {tab === 'todo' && renderTodo()}
            {tab === 'animes' && renderAnimes()}
            {tab === 'usuarios' && renderUsuarios()}
            {tab === 'resenas' && renderResenas()}
            {tab === 'comunidades' && renderComunidades()}
            {tab === 'listas' && renderListas()}
          </div>
        )}
      </div>
    </Layout>
  )
}
