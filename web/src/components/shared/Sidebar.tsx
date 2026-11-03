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
  ChevronUp,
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
  const navRef = useRef<HTMLElement>(null)
  const pieRef = useRef<HTMLDivElement>(null)
  const [tieneOverflow, setTieneOverflow] = useState(false)
  const [alFinal, setAlFinal] = useState(false)

  const actualizarScroll = useCallback(() => {
    const el = navRef.current
    if (!el) return
    const llegoAlFinal = el.scrollHeight - el.scrollTop - el.clientHeight <= 10
    setAlFinal(llegoAlFinal)
  }, [])

  // Decide si hace falta el botón de scroll y recorta el alto visible del menú al último
  // icono que cabe entero, para que nunca asome un icono cortado por abajo
  const ajustarAltoVisible = useCallback(() => {
    const el = navRef.current
    if (!el) return
    el.style.maxHeight = ''
    // El espacio del pie cuenta como libre: si sin él cabe todo, el pie sobra
    const altoPie = pieRef.current?.offsetHeight ?? 0
    const hayOverflow = el.scrollHeight > el.clientHeight + altoPie + 4
    setTieneOverflow(hayOverflow)
    if (hayOverflow) {
      const disponible = el.clientHeight
      const inicio = el.getBoundingClientRect().top - el.scrollTop
      let alto = 0
      for (const hijo of Array.from(el.children) as HTMLElement[]) {
        // Basta con que quepa el icono: el relleno inferior del enlace puede quedar recortado
        const icono = hijo.querySelector('svg') ?? hijo
        const fondoIcono = icono.getBoundingClientRect().bottom - inicio
        if (fondoIcono + 4 > disponible) break
        const fondo = hijo.getBoundingClientRect().bottom - inicio
        if (hijo.offsetHeight > 4) alto = Math.min(fondo, disponible) // no terminar en un divisor
      }
      if (alto > 0) el.style.maxHeight = `${Math.floor(alto)}px`
    }
    actualizarScroll()
  }, [actualizarScroll])

  useEffect(() => {
    const el = navRef.current
    if (!el) return
    ajustarAltoVisible()
    const ro = new ResizeObserver(ajustarAltoVisible)
    if (el.parentElement) ro.observe(el.parentElement)
    window.addEventListener('resize', ajustarAltoVisible)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', ajustarAltoVisible)
    }
  }, [ajustarAltoVisible, usuario])

  // El botón de scroll del pie aparece con el overflow y resta espacio: volver a medir
  useEffect(() => {
    ajustarAltoVisible()
  }, [ajustarAltoVisible, tieneOverflow])

  const handleToggleScroll = () => {
    const el = navRef.current
    if (!el) return
    if (alFinal) {
      el.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      el.scrollBy({ top: el.clientHeight, behavior: 'smooth' })
    }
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
    <aside className={`${styles.sidebar} ${styles.sidebarCollapsed}`}>
      <Link to="/" className={`${styles.sidebarBrand} ${styles.noTextDecoration}`} aria-label="Inicio">
        <img src="/nakama-cat.png" alt="Nakama Logo" className={styles.logoIconImg} />
      </Link>

      <nav
        ref={navRef}
        onScroll={actualizarScroll}
        className={styles.sidebarMenu}
      >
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

      {/* Perfil va fijo en el pie (encima de la flecha) para que siempre se vea sin tener que desplazar el menú */}
      <div className={styles.sidebarFooter}>
        <div className={styles.menuDivider} />
        <Link to={perfilPath} className={`${styles.menuLink} ${isActive('/perfil') && !isActive('/perfil/' + (usuario?.username || '') + '/estadisticas') ? styles.menuLinkActive : ''}`} aria-label="Perfil">
          <User className={styles.menuIcon} size={16} />
        </Link>
        {tieneOverflow && (
          <div ref={pieRef} className={styles.sidebarFooterScroll}>
            <div className={styles.menuDivider} />
            <button
              type="button"
              className={styles.expandMenuBtn}
              onClick={handleToggleScroll}
              aria-label={alFinal ? 'Subir al inicio del menú' : 'Ver más opciones abajo'}
              title={alFinal ? 'Subir al inicio' : 'Ver más opciones'}
            >
              {alFinal ? (
                <ChevronUp className={styles.menuIcon} size={16} />
              ) : (
                <ChevronDown className={styles.menuIcon} size={16} />
              )}
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
