import React, { useState } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Layout } from '../../../components/shared/Layout'
import { useAuth } from '../../../hooks/useAuth'
import { SEO } from '../../../components/shared/SEO'
import { FollowListModal } from '../components/FollowListModal'
import { getPixelSvgForLogro, sanitizeLogroSvg } from '../../../lib/achievements'
import DOMPurify from 'dompurify'
import styles from './PerfilPage.module.css'

// Subcomponents
import { PerfilTabResenas } from '../components/PerfilTabResenas'
import { PerfilTabListas } from '../components/PerfilTabListas'
import { PerfilTabActividad } from '../components/PerfilTabActividad'
import { PerfilTabMedallas } from '../components/PerfilTabMedallas'
import { usePerfil, useBibliotecaPerfil, useSeguirToggle, useEquiparLogro, useBloquearUsuario } from '../queries'
import { NoEncontrado } from '../../../components/shared/NoEncontrado'

type Tab = 'resenas' | 'listas' | 'actividad' | 'medallas'

export const PerfilPage: React.FC = () => {
  const { username } = useParams<{ username: string }>()
  const { usuario: yo } = useAuth()
  const usernameLimpio = username?.startsWith('@') ? username.substring(1) : username;
  
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  
  const tab = (searchParams.get('tab') as Tab) || 'resenas'
  const listQuery = searchParams.get('list')

  const setTab = (newTab: Tab) => {
    searchParams.set('tab', newTab)
    if (newTab !== 'listas') searchParams.delete('list')
    setSearchParams(searchParams)
  }

  const handleListaSelect = (listaNombre: string | null) => {
    if (listaNombre) {
      searchParams.set('list', listaNombre)
    } else {
      searchParams.delete('list')
    }
    setSearchParams(searchParams)
  }

  // --- Queries ---
  const { data: perfil, isLoading: cargandoPerfil, isError } = usePerfil(usernameLimpio)

  // Para mostrar los favoritos en el header
  const { data: listaPublica = [] } = useBibliotecaPerfil(perfil?.id)

  // Las reseñas se cargan aquí para pasarlas a Listas (para mostrar las calificaciones) y poder mostrar el contador en el header
  // Las reseñas se cargan aquí para pasarlas a Listas (para mostrar las calificaciones) y poder mostrar el contador en el header
  // (Assuming we want to use the API directly or a hook, let's just use the queryClient or api inside the component if we don't have the hook here)
  const { data: resenas = [] } = useQuery({
    queryKey: ['resenas-usuario', perfil?.id],
    queryFn: async () => {
      const { resenasPerfilApi } = await import('../api');
      return resenasPerfilApi.getResenas(perfil?.id)
    },
    enabled: !!perfil?.id
  })

  // --- UI State ---
  const [modalAbierto, setModalAbierto] = useState(false)
  const [modalTipo, setModalTipo] = useState<'seguidores' | 'siguiendo'>('seguidores')

  const openModal = (tipo: 'seguidores' | 'siguiendo') => {
    if (!perfil) return
    setModalTipo(tipo)
    setModalAbierto(true)
  }

  // --- Mutations ---
  const toggleSeguirMutation = useSeguirToggle(usernameLimpio, perfil?.id)
  const equiparLogroMutation = useEquiparLogro(usernameLimpio)
  const bloquearMutation = useBloquearUsuario(usernameLimpio, perfil?.id)

  const handleBloquear = () => {
    if (window.confirm(`¿Seguro que deseas bloquear a @${perfil.username}? No podrá ver tu perfil ni interactuar contigo.`)) {
      bloquearMutation.mutate()
    }
  }

  // --- Rendering ---
  if (isError) return <Layout><NoEncontrado titulo="Este usuario no existe" mensaje="Puede que haya cambiado de nombre o que la cuenta ya no exista." /></Layout>
  
  if (cargandoPerfil || !perfil) return (
    <Layout>
      <div className={styles.bannerWrap}><div className={styles.bannerDefault} /></div>
      <div className={styles.header}>
        <div className={styles.avatarWrap}>
          <div className={styles.avatarFallback} style={{ background: 'var(--color-surface-2)', animation: 'pulse 1.5s ease-in-out infinite' }} />
        </div>
        <div className={styles.headerInfo} style={{ gap: 8 }}>
          <div style={{ height: 28, width: 220, background: 'var(--color-surface-2)', borderRadius: 6, animation: 'pulse 1.5s ease-in-out infinite' }} />
          <div style={{ height: 16, width: 120, background: 'var(--color-surface-2)', borderRadius: 6, animation: 'pulse 1.5s ease-in-out infinite' }} />
        </div>
      </div>
    </Layout>
  )

  const esMiPerfil = !!(yo && yo.id === perfil.id)
  const favoritos = listaPublica.filter((x: { esFavorito?: boolean }) => x.esFavorito)

  return (
    <Layout>
      <SEO 
        title={`${perfil.nombreDisplay || perfil.username} (@${perfil.username})`}
        description={perfil.bio || `Perfil de ${perfil.username} en Nakama.`}
        image={perfil.avatarUrl || 'https://nakama-app.com/og-default.jpg'}
        type="profile"
      />
      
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
              <h1 className={styles.nombre}>
                {perfil.nombreDisplay || perfil.username}
                {perfil.logroDestacado && (
                  <span 
                    title={`Logro destacado: ${perfil.logroDestacado.nombre}`}
                    style={{ display: 'inline-flex', alignItems: 'center', marginLeft: '8px', verticalAlign: 'middle', width: 24, height: 24 }}
                    dangerouslySetInnerHTML={{ __html: sanitizeLogroSvg(getPixelSvgForLogro(perfil.logroDestacado)) }}
                  />
                )}
              </h1>
              {esMiPerfil && (
                <Link to="/perfil/editar" className={`${styles.btnAction} ${styles.btnActionOutlined}`} style={{ textDecoration: 'none', padding: '4px 12px', fontSize: '12px', minWidth: 'auto' }}>Editar perfil</Link>
              )}
            </div>
            <p className={styles.username}>@{perfil.username}</p>
          </div>

          <div className={styles.statsRow}>
            <div className={styles.statItem}>
              <strong>{perfil.totalResenas ?? resenas.length}</strong> reseñas
            </div>
            <div role="button" tabIndex={0} className={`${styles.statItem} ${styles.statClickable}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => openModal('seguidores')}>
              <strong>{perfil.totalSeguidores ?? 0}</strong> seguidores
            </div>
            <div role="button" tabIndex={0} className={`${styles.statItem} ${styles.statClickable}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => openModal('siguiendo')}>
              <strong>{perfil.totalSiguiendo ?? 0}</strong> siguiendo
            </div>
          </div>

          {perfil.bio && <p className={styles.bio}>{perfil.bio}</p>}

          <div className={styles.actionsRow}>
            {!esMiPerfil && yo && (
              <>
                <button
                  className={`${styles.btnAction} ${perfil.esSeguido ? styles.btnActionOutlined : styles.btnActionSolid}`}
                  onClick={() => toggleSeguirMutation.mutate()}
                >
                  {perfil.esSeguido ? 'Siguiendo' : 'Seguir'}
                </button>
                <button
                  className={`${styles.btnAction} ${styles.btnActionOutlined}`}
                  style={{ color: '#ff4b4b', borderColor: 'rgba(255, 75, 75, 0.4)' }}
                  onClick={handleBloquear}
                  disabled={bloquearMutation.isPending}
                  title="Bloquear usuario"
                >
                  Bloquear
                </button>
              </>
            )}
          </div>
        </div>

        {favoritos.length > 0 && (
          <div className={styles.favoritosWrap}>
            <h3 className={styles.favoritosTitle}>Favoritos</h3>
            <div className={styles.favoritosList}>
              {favoritos.map((f: { animeId: string, anime: { externalId: string, titulo: string, imagenUrl: string } }) => (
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
            onClick={() => setTab(t)}
          >
            {t === 'resenas' ? 'Reseñas' : t === 'listas' ? 'Listas' : t === 'actividad' ? 'Actividad' : 'Logros'}
          </button>
        ))}
      </div>

      <div className={styles.contenido}>
        {tab === 'resenas' && (
          <PerfilTabResenas perfilId={perfil.id} esMiPerfil={esMiPerfil} />
        )}

        {tab === 'listas' && (
          <PerfilTabListas 
            perfilId={perfil.id} 
            esMiPerfil={esMiPerfil} 
            listaSeleccionadaParam={listQuery}
            onListaSelect={handleListaSelect}
            resenas={resenas}
          />
        )}

        {tab === 'actividad' && (
          <PerfilTabActividad usernameLimpio={usernameLimpio || ''} />
        )}

        {tab === 'medallas' && (
          <PerfilTabMedallas 
            perfilId={perfil.id} 
            esMiPerfil={esMiPerfil} 
            logroDestacadoId={perfil.logroDestacadoId}
            onEquiparLogro={(id) => equiparLogroMutation.mutate(id)}
          />
        )}
      </div>

      {modalAbierto && (
        <FollowListModal
          isOpen={modalAbierto}
          onClose={() => setModalAbierto(false)}
          usuarioId={perfil.id}
          tipo={modalTipo}
          titulo={modalTipo === 'seguidores' ? 'Seguidores' : 'Siguiendo'}
        />
      )}
    </Layout>
  )
}
