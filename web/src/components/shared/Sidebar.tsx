import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Home,
  Compass,
  MessageSquare,
  Trophy,
  User,
  Settings,
  Users,
  Library,
  Table2,
  Calendar,
  Crown,
  ChevronDown,
  Shield,
  ShoppingBag,
} from 'lucide-react'
import { RuletaIcon } from '../icons/RuletaIcon'
import { useAuth } from '../../hooks/useAuth'
import { sharedApi } from './api'
import { showAuthRequiredToast } from '../../lib/authToast'
import styles from './Sidebar.module.css'

// Prefetch data when user hovers over a nav link
const prefetchMap: Record<string, string[]> = {
  '/':          ['/api/animes/populares'],
  '/descubrir': ['/api/animes/populares', '/api/animes/populares?genero=Action', '/api/animes/populares?genero=Romance'],
  '/ranking':   ['/api/animes/populares'],
  '/feed':      ['/api/feed'],
}

function prefetch(path: string) {
  const urls = prefetchMap[path]
  if (!urls) return
  urls.forEach(url => {
    sharedApi.prefetch(url).catch(() => {}) // silent prefetch
  })
}

export const Sidebar: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { usuario } = useAuth()
  const asideRef = useRef<HTMLElement>(null)
  const [hayMasAbajo, setHayMasAbajo] = useState(false)

  const actualizarScroll = useCallback(() => {
    const el = asideRef.current
    if (!el) return
    setHayMasAbajo(el.scrollHeight - el.scrollTop - el.clientHeight > 8)
  }, [])

  useEffect(() => {
    const el = asideRef.current
    if (!el) return
    actualizarScroll()
    const ro = new ResizeObserver(actualizarScroll)
    ro.observe(el)
    const nav = el.querySelector('nav')
    if (nav) ro.observe(nav)
    window.addEventListener('resize', actualizarScroll)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', actualizarScroll)
    }
  }, [actualizarScroll, usuario])

  const bajarMenu = () => {
    asideRef.current?.scrollBy({ top: 160, behavior: 'smooth' })
  }
  
  const perfilPath = usuario?.username ? `/perfil/${usuario.username}` : (usuario ? '/perfil/editar' : '/auth')

  const isActive = (path: string) => {
    if (path === '/' && location.pathname !== '/') return false
    return location.pathname.startsWith(path)
  }

  const handleProtectedNavigation = (e: React.MouseEvent, path: string) => {
    if (!usuario) {
      e.preventDefault()
      showAuthRequiredToast()
      navigate('/auth', {
        state: { message: 'Debes Iniciar Sesión para acceder a esta función', from: path },
      })
    }
  }

  return (
    <aside
      ref={asideRef}
      onScroll={actualizarScroll}
      className={`${styles.sidebar} ${styles.sidebarCollapsed}`}
    >
      <Link to="/" className={`${styles.sidebarBrand} ${styles.noTextDecoration}`} aria-label="Inicio">
        <img src="/nakama-cat.png" alt="Nakama Logo" className={styles.logoIconImg} />
      </Link>

      <nav className={styles.sidebarMenu}>
        <Link to="/" onMouseEnter={() => prefetch('/')} className={`${styles.menuLink} ${isActive('/') ? styles.menuLinkActive : ''}`} aria-label="Inicio">
          <Home className={styles.menuIcon} size={16} />
        </Link>
        <Link
          to="/feed"
          onMouseEnter={() => prefetch('/feed')}
          onClick={(e) => handleProtectedNavigation(e, '/feed')}
          className={`${styles.menuLink} ${isActive('/feed') ? styles.menuLinkActive : ''}`}
          aria-label="Feed"
        >
          <MessageSquare className={styles.menuIcon} size={16} />
        </Link>
        <Link to="/descubrir" onMouseEnter={() => prefetch('/descubrir')} className={`${styles.menuLink} ${isActive('/descubrir') ? styles.menuLinkActive : ''}`} aria-label="Descubrir">
          <Compass className={styles.menuIcon} size={16} />
        </Link>
        <Link
          to="/mi-lista"
          onClick={(e) => handleProtectedNavigation(e, '/mi-lista')}
          className={`${styles.menuLink} ${isActive('/mi-lista') ? styles.menuLinkActive : ''}`}
          aria-label="Mis Listas"
        >
          <Library className={styles.menuIcon} size={16} />
        </Link>
        <Link to="/calendario" className={`${styles.menuLink} ${isActive('/calendario') ? styles.menuLinkActive : ''}`} aria-label="Calendario">
          <Calendar className={styles.menuIcon} size={16} />
        </Link>
        <Link to="/comunidades" className={`${styles.menuLink} ${isActive('/comunidades') ? styles.menuLinkActive : ''}`} aria-label="Comunidades">
          <Users className={styles.menuIcon} size={16} />
        </Link>
        <Link
          to="/ruleta"
          onClick={(e) => handleProtectedNavigation(e, '/ruleta')}
          className={`${styles.menuLink} ${isActive('/ruleta') ? styles.menuLinkActive : ''}`}
          aria-label="Ruleta"
        >
          <RuletaIcon className={styles.menuIcon} size={16} />
        </Link>
        <Link to="/tierlist" className={`${styles.menuLink} ${isActive('/tierlist') ? styles.menuLinkActive : ''}`} aria-label="Tier Lists">
          <Table2 className={styles.menuIcon} size={16} />
        </Link>
        <Link to="/ranking" onMouseEnter={() => prefetch('/ranking')} className={`${styles.menuLink} ${isActive('/ranking') ? styles.menuLinkActive : ''}`} aria-label="Ranking">
          <Trophy className={styles.menuIcon} size={16} />
        </Link>
        <Link to="/tienda" className={`${styles.menuLink} ${isActive('/tienda') ? styles.menuLinkActive : ''}`} aria-label="Tienda">
          <ShoppingBag className={styles.menuIcon} size={16} />
        </Link>

        <div className={styles.menuDivider} />

        <Link to={perfilPath} className={`${styles.menuLink} ${isActive('/perfil') && !isActive('/perfil/' + (usuario?.username || '') + '/estadisticas') ? styles.menuLinkActive : ''}`} aria-label="Perfil">
          <User className={styles.menuIcon} size={16} />
        </Link>
        <Link to="/configuracion" className={`${styles.menuLink} ${isActive('/configuracion') ? styles.menuLinkActive : ''}`} aria-label="Configuración">
          <Settings className={styles.menuIcon} size={16} />
        </Link>

        <div className={styles.menuDivider} />

        {/* Botón Nakama Plus */}
        <Link
          to="/premium"
          className={`${styles.menuLink} ${styles.premiumLink} ${isActive('/premium') ? styles.premiumLinkActive : ''}`}
          aria-label="Premium"
        >
          <Crown size={16} className={styles.premiumIcon} />
        </Link>

        {usuario?.rol === 'ADMIN' && (
          <>
            <div className={styles.menuDivider} />
            <Link
              to="/admin/merchandising"
              className={`${styles.menuLink} ${isActive('/admin') ? styles.menuLinkActive : ''}`}
              aria-label="Panel de Administración"
            >
              <Shield size={16} className={`${styles.menuIcon} ${styles.adminIcon}`} />
            </Link>
          </>
        )}
      </nav>

      <div className={styles.scrollHintWrap}>
        {hayMasAbajo && (
          <button
            type="button"
            className={styles.scrollHintBtn}
            onClick={bajarMenu}
            aria-label="Ver más opciones del menú"
            title="Ver más"
          >
            <ChevronDown size={16} />
          </button>
        )}
      </div>
    </aside>
  )
}
