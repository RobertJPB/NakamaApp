import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Home, Compass, MessageSquare, Users, User } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import toast from 'react-hot-toast'
import styles from './BottomNav.module.css'

export const BottomNav: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { usuario } = useAuth()
  const [, setShowMenu] = React.useState(false)

  const perfilPath = usuario?.username ? `/perfil/${usuario.username}` : (usuario ? '/perfil/editar' : '/auth')

  const isActive = (path: string) => {
    if (path === '/' && location.pathname !== '/') return false
    return location.pathname.startsWith(path)
  }

  // Cierra el menú al cambiar de ruta
  React.useEffect(() => {
    setShowMenu(false)
  }, [location.pathname])

  return (
    <nav className={styles.bottomNav}>
      {/* Inicio */}
      <Link to="/" className={`${styles.navItem} ${isActive('/') ? styles.active : ''}`}>
        <div className={styles.iconWrap}>
          <Home size={22} strokeWidth={isActive('/') ? 2.5 : 1.8} />
        </div>
        <span className={styles.label}>Inicio</span>
      </Link>

      {/* Descubrir */}
      <Link to="/descubrir" className={`${styles.navItem} ${isActive('/descubrir') ? styles.active : ''}`}>
        <div className={styles.iconWrap}>
          <Compass size={22} strokeWidth={isActive('/descubrir') ? 2.5 : 1.8} />
        </div>
        <span className={styles.label}>Descubrir</span>
      </Link>

      {/* Feed */}
      <Link
        to="/feed"
        className={`${styles.navItem} ${isActive('/feed') ? styles.active : ''}`}
        onClick={(e) => {
          if (!usuario) {
            e.preventDefault()
            toast('Debes Iniciar Sesión para acceder a esta función', {
              icon: '🔒',
              id: 'auth-required-toast',
            })
            navigate('/auth', {
              state: { message: 'Debes Iniciar Sesión para acceder a esta función', from: '/feed' },
            })
          }
        }}
      >
        <div className={styles.iconWrap}>
          <MessageSquare size={22} strokeWidth={isActive('/feed') ? 2.5 : 1.8} />
        </div>
        <span className={styles.label}>Feed</span>
      </Link>



      {/* Comunidades */}
      <Link to="/comunidades" className={`${styles.navItem} ${isActive('/comunidades') ? styles.active : ''}`}>
        <div className={styles.iconWrap}>
          <Users size={22} strokeWidth={isActive('/comunidades') ? 2.5 : 1.8} />
        </div>
        <span className={styles.label}>Comunidades</span>
      </Link>


      {/* Perfil */}
      <Link to={perfilPath} className={`${styles.navItem} ${(isActive('/perfil') || isActive('/auth')) ? styles.active : ''}`}>
        <div className={styles.iconWrap}>
          {usuario?.avatarUrl ? (
            <img
              src={usuario.avatarUrl}
              alt="perfil"
              className={`${styles.avatarThumb} ${(isActive('/perfil') || isActive('/auth')) ? styles.avatarActive : ''}`}
            />
          ) : usuario ? (
            <div className={`${styles.avatarFallback} ${(isActive('/perfil') || isActive('/auth')) ? styles.avatarActive : ''}`}>
              {(usuario?.nombreDisplay?.[0] || usuario?.username?.[0] || '?').toUpperCase()}
            </div>
          ) : (
            <User size={22} strokeWidth={isActive('/auth') ? 2.5 : 1.8} />
          )}
        </div>
        <span className={styles.label}>Perfil</span>
      </Link>
    </nav>
  )
}
