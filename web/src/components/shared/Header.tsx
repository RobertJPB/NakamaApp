import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Sliders, Bell, Menu, X, Library, Table2, Settings, Trophy, LogOut, BarChart2, Calendar, Crown, ShoppingBag } from 'lucide-react'
import { RuletaIcon } from '../icons/RuletaIcon'
import { getPixelSvgForLogro, sanitizeLogroSvg } from '../../lib/achievements'
import DOMPurify from 'dompurify'
import { useAuth } from '../../hooks/useAuth'
import { useNotificaciones } from '../../hooks/useNotificaciones'
import { api } from '../../lib/axios'
import styles from './Header.module.css'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'

export const Header: React.FC = () => {
  const { usuario, estaAutenticado, signOut, cargando } = useAuth()
  const { notificaciones, noLeidas, marcarComoLeida, marcarTodasComoLeidas } = useNotificaciones()
  const navigate = useNavigate()
  const [busqueda, setBusqueda] = useState('')
  const [animesRes, setAnimesRes] = useState<{ id?: string, externalId?: string, imagenUrl?: string, titulo?: string, temporadaAnio?: string, estadoEmision?: string }[]>([])
  const [estrenosRes, setEstrenosRes] = useState<{ mal_id?: string, title?: string, images?: { webp?: { image_url?: string } }, aired?: { string?: string } }[]>([])
  const [usuariosRes, setUsuariosRes] = useState<{ id: string, username: string, avatarUrl?: string, nombreDisplay?: string, _count?: { seguidores?: number } }[]>([])
  const [buscando, setBuscando] = useState(false)
  const [mostrarNotif, setMostrarNotif] = useState(false)
  const [searchExpanded, setSearchExpanded] = useState(false)
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false)
  const [busquedasRecientes, setBusquedasRecientes] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('busquedasRecientes') || '[]') } catch { return [] }
  })

  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (busqueda.trim().length < 2) {
      setAnimesRes([])
      setUsuariosRes([])
      return
    }
    const timer = setTimeout(async () => {
      setBuscando(true)
      try {
        const [animesResp, usuariosResp, estrenosResp] = await Promise.all([
          api.get(`/api/animes?busqueda=${encodeURIComponent(busqueda)}&limit=4`).catch(() => ({ data: [] })),
          api.get(`/api/usuarios/buscar?q=${encodeURIComponent(busqueda)}`).catch(() => ({ data: [] })),
          fetch(`https://api.jikan.moe/v4/anime?status=upcoming&q=${encodeURIComponent(busqueda)}&limit=3`).then(res => res.json()).catch(() => ({ data: [] }))
        ])
        setAnimesRes(Array.isArray(animesResp.data) ? animesResp.data : (animesResp.data.animes ?? []))
        setUsuariosRes(Array.isArray(usuariosResp.data) ? usuariosResp.data : [])
        setEstrenosRes(Array.isArray(estrenosResp.data) ? estrenosResp.data : [])
      } finally {
        setBuscando(false)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [busqueda])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAnimesRes([])
        setUsuariosRes([])
        setEstrenosRes([])
        setIsSearchFocused(false)
      }
      if (!(e.target as Element).closest(`.${styles.notifWrapper}`)) {
        setMostrarNotif(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const closeDropdown = () => {
    setAnimesRes([])
    setUsuariosRes([])
    setEstrenosRes([])
    setBusqueda('')
    setSearchExpanded(false)
    setIsSearchFocused(false)
  }

  const guardarBusqueda = (query: string) => {
    if (!query.trim()) return
    const q = query.trim()
    const nuevas = [q, ...busquedasRecientes.filter(b => b !== q)].slice(0, 5)
    setBusquedasRecientes(nuevas)
    localStorage.setItem('busquedasRecientes', JSON.stringify(nuevas))
  }

  const hayResultados = animesRes.length > 0 || usuariosRes.length > 0 || estrenosRes.length > 0
  const renderNotificaciones = () => (
    <div className={styles.notifWrapper}>
      <button
        className={styles.headerActionBtn}
        title="Notificaciones"
        onClick={() => setMostrarNotif(!mostrarNotif)}
      >
        <Bell size={18} />
        {noLeidas > 0 && <span className={styles.badgeCount}>{noLeidas > 9 ? '+9' : noLeidas}</span>}
      </button>

      {mostrarNotif && (
        <div className={styles.notifDropdown}>
          <div className={styles.notifHeader}>
            <span>Notificaciones</span>
            {noLeidas > 0 && (
              <button className={styles.notifMarkAll} onClick={marcarTodasComoLeidas}>
                Marcar todas como leídas
              </button>
            )}
          </div>
          <div className={styles.notifList}>
            {notificaciones.length === 0 ? (
              <div className={styles.notifEmpty}>No tienes notificaciones.</div>
            ) : (
              notificaciones.map((n: { id: string, leida: boolean, actor?: { username?: string, avatarUrl?: string, nombreDisplay?: string }, tipo?: string, mensaje?: string, creadoEn: string }) => (
                <button
                  key={n.id}
                  className={`${styles.notifItem} ${n.leida ? '' : styles.unread}`}
                  onClick={() => {
                    if (!n.leida) marcarComoLeida(n.id)
                    setMostrarNotif(false)
                    if (n.actor?.username) {
                      if (n.tipo === 'like_resena' || n.tipo === 'comentario_publicacion') {
                        navigate(`/perfil/${usuario?.username}`)
                      } else {
                        navigate(`/perfil/${n.actor.username}`)
                      }
                    }
                  }}
                >
                  <div className={styles.notifAvatar}>
                    {n.actor?.avatarUrl
                      ? <img src={n.actor.avatarUrl} alt="" />
                      : <div className={styles.notifAvatarFallback}>{(n.actor?.nombreDisplay?.[0] || 'U').toUpperCase()}</div>
                    }
                  </div>
                  <div className={styles.notifContent}>
                    <strong>{n.actor?.nombreDisplay}</strong> {n.mensaje}
                    <span className={styles.notifTime}>
                      {formatDistanceToNow(new Date(n.creadoEn), { addSuffix: true, locale: es })}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <header className={styles.headerContainer}>


      <div className={styles.headerMain}>
        <div className={styles.headerLeft}>
          {!searchExpanded && (
            <Link to="/" className={styles.logoLink}>
              <img src="/nakama-cat.png" alt="Nakama Logo" className={styles.logoImg} />
            </Link>
          )}

          <div className={`${styles.searchBarWrapper} ${searchExpanded ? styles.searchExpanded : ''}`} ref={dropdownRef}>
            <div className={styles.searchBar}>
              <Search
                className={styles.searchIcon}
                size={18}
                onClick={() => {
                  if (window.innerWidth <= 768) {
                    setSearchExpanded(true)
                  }
                }}
              />
              <input
                type="text"
                placeholder="Buscar animes o usuarios..."
                value={busqueda}
                onFocus={() => setIsSearchFocused(true)}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && busqueda.trim().length > 1) {
                    guardarBusqueda(busqueda)
                    closeDropdown()
                    navigate(`/buscar?q=${encodeURIComponent(busqueda.trim())}`)
                  }
                }}
              />
              {searchExpanded && (
                <button className={styles.searchCloseBtn} onClick={(e) => { e.stopPropagation(); setSearchExpanded(false); }}>
                  <X size={20} />
                </button>
              )}
              <button className={styles.filterBtn} onClick={() => navigate('/buscar')}>
                <Sliders size={18} />
              </button>
            </div>

            {(hayResultados || buscando || (isSearchFocused && busquedasRecientes.length > 0 && busqueda.trim().length < 2)) && (
              <div className={styles.searchDropdown}>
                {buscando ? (
                  <div className={styles.searchLoading}>Buscando...</div>
                ) : hayResultados ? (
                  <>
                    {/* Sección Usuarios */}
                    {usuariosRes.length > 0 && (
                      <div>
                        <div className={styles.searchSectionLabel}>Usuarios</div>
                        {usuariosRes.map(user => (
                          <div role="button" tabIndex={0}
                            key={user.id}
                            className={styles.searchResultItem}
                            onClick={() => { closeDropdown(); navigate(`/perfil/${user.username}`) }}
                          >
                            <div className={styles.userAvatarWrap}>
                              {user.avatarUrl
                                ? <img src={user.avatarUrl} alt={user.username} className={styles.userAvatarImg} />
                                : <div className={styles.userAvatarFallback}>{(user.nombreDisplay?.[0] || user.username?.[0] || 'U').toUpperCase()}</div>
                              }
                            </div>
                            <div className={styles.searchResultInfo}>
                              <div className={styles.searchResultTitle}>{user.nombreDisplay || user.username}</div>
                              <div className={styles.searchResultYear}>@{user.username} · {user._count?.seguidores ?? 0} seguidores</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Sección Animes */}
                    {animesRes.length > 0 && (
                      <div>
                        <div className={styles.searchSectionLabel}>Animes</div>
                        {animesRes.map(anime => (
                          <div role="button" tabIndex={0}
                            key={anime.id || anime.externalId}
                            className={styles.searchResultItem}
                            onClick={() => { closeDropdown(); navigate(`/anime/${anime.externalId}`) }}
                          >
                            <img src={anime.imagenUrl} alt={anime.titulo} className={styles.searchResultImg} />
                            <div className={styles.searchResultInfo}>
                               <div className={styles.searchResultTitle}>{anime.titulo}</div>
                               <div className={styles.searchResultYear}>{anime.temporadaAnio || anime.estadoEmision}</div>
                            </div>
                          </div>
                        ))}
                        <div role="button" tabIndex={0}
                          className={styles.searchVerTodos}
                          onClick={() => { guardarBusqueda(busqueda); closeDropdown(); navigate(`/descubrir?q=${encodeURIComponent(busqueda.trim())}`) }}
                        >
                          Ver todos los animes →
                        </div>
                      </div>
                    )}

                    {/* Sección Estrenos */}
                    {estrenosRes.length > 0 && (
                      <div>
                        <div className={styles.searchSectionLabel}>Próximos Estrenos</div>
                        {estrenosRes.map(anime => (
                          <div role="button" tabIndex={0}
                            key={anime.mal_id}
                            className={styles.searchResultItem}
                            onClick={() => { closeDropdown(); navigate(`/anime/${anime.mal_id}`) }}
                          >
                            <img src={anime.images?.webp?.image_url} alt={anime.title} className={styles.searchResultImg} />
                            <div className={styles.searchResultInfo}>
                               <div className={styles.searchResultTitle}>{anime.title}</div>
                               <div className={styles.searchResultYear}>{anime.aired?.string || 'Próximamente'}</div>
                            </div>
                          </div>
                        ))}
                        <div role="button" tabIndex={0}
                          className={styles.searchVerTodos}
                          onClick={() => { guardarBusqueda(busqueda); closeDropdown(); navigate(`/calendario`) }}
                        >
                          Ir al Calendario →
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div>
                    <div className={styles.searchSectionLabel}>
                      Búsquedas recientes
                    </div>
                    {busquedasRecientes.map(q => (
                      <div role="button" tabIndex={0}
                        key={q}
                        className={styles.searchResultItem}
                        onClick={() => {
                          guardarBusqueda(q)
                          closeDropdown()
                          navigate(`/buscar?q=${encodeURIComponent(q)}`)
                        }}
                      >
                        <Search size={16} style={{ opacity: 0.5, marginRight: '12px', flexShrink: 0 }} />
                        <div className={styles.searchResultInfo} style={{ flex: 1 }}>
                          <div className={styles.searchResultTitle}>{q}</div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const nuevas = busquedasRecientes.filter(b => b !== q);
                            setBusquedasRecientes(nuevas);
                            localStorage.setItem('busquedasRecientes', JSON.stringify(nuevas));
                          }}
                          style={{ background: 'transparent', border: 'none', color: 'var(--color-texto-muted)', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}
                          title="Eliminar búsqueda"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className={styles.headerRightMobile}>
          {!estaAutenticado && !searchExpanded && !cargando && (
            <Link to="/auth" className={styles.mobileLoginBtn}>
              Iniciar Sesión
            </Link>
          )}
          {estaAutenticado && !searchExpanded && renderNotificaciones()}
          {!searchExpanded && (
            <button className={styles.mobileMenuBtn} onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}>
              <Menu size={24} className={`${styles.hamburgerIcon} ${menuMovilAbierto ? styles.hamburgerIconOpen : ''}`} />
            </button>
          )}

          {menuMovilAbierto && (
            <>
              <div role="button" tabIndex={0} className={styles.mobileMenuOverlay} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => setMenuMovilAbierto(false)} />
              <div className={styles.mobileMenuDropdown}>
                <div className={styles.mobileMenuHeader}>
                  <img src="/nakama-cat.png" alt="Nakama Logo" className={styles.mobileMenuLogo} />
                  <button className={styles.mobileMenuClose} onClick={() => setMenuMovilAbierto(false)}>
                    <X size={24} />
                  </button>
                </div>
                
                <Link to="/mi-lista" className={styles.mobileMenuLink} onClick={() => setMenuMovilAbierto(false)}>
                  <Library size={18} /> Mis Listas
                </Link>
                <Link to="/calendario" className={styles.mobileMenuLink} onClick={() => setMenuMovilAbierto(false)}>
                  <Calendar size={18} /> Estrenos
                </Link>
                <Link to="/tierlist" className={styles.mobileMenuLink} onClick={() => setMenuMovilAbierto(false)}>
                  <Table2 size={18} /> Tier Lists
                </Link>
                <Link to="/ruleta" className={styles.mobileMenuLink} onClick={() => setMenuMovilAbierto(false)}>
                  <RuletaIcon size={18} /> Ruleta
                </Link>
                <Link to="/ranking" className={styles.mobileMenuLink} onClick={() => setMenuMovilAbierto(false)}>
                  <Trophy size={18} /> Ranking
                </Link>
                <Link to="/tienda" className={styles.mobileMenuLink} onClick={() => setMenuMovilAbierto(false)}>
                  <ShoppingBag size={18} /> Tienda
                </Link>
                {estaAutenticado && (
                  <Link to={`/perfil/${usuario?.username}/estadisticas`} className={styles.mobileMenuLink} onClick={() => setMenuMovilAbierto(false)}>
                    <BarChart2 size={18} /> Estadísticas
                  </Link>
                )}
                <div className={styles.dropdownDivider} style={{ margin: '8px 0', backgroundColor: 'rgba(255,255,255,0.05)', height: '1px' }} />
                <Link to="/premium" className={styles.mobileMenuLink} onClick={() => setMenuMovilAbierto(false)}>
                  <Crown size={18} style={{ color: '#ffc107' }} /> Premium
                </Link>
                <Link to="/configuracion" className={styles.mobileMenuLink} onClick={() => setMenuMovilAbierto(false)}>
                  <Settings size={18} /> Configuración
                </Link>
                {estaAutenticado && (
                  <button
                    className={`${styles.mobileMenuLink} ${styles.mobileMenuLinkDanger}`}
                    style={{ color: '#ef4444', width: '100%', border: 'none', background: 'transparent', textAlign: 'left', cursor: 'pointer' }}
                    onClick={async () => {
                      setMenuMovilAbierto(false)
                      sessionStorage.setItem('isLoggingOut', 'true')
                      await signOut()
                      navigate('/')
                    }}
                  >
                    <LogOut size={18} /> Cerrar sesión
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <div className={styles.headerRight}>
          {estaAutenticado && renderNotificaciones()}

          {estaAutenticado ? (
            <div className={styles.profileWidgetContainer}>
              <Link to={usuario?.username ? `/perfil/${usuario?.username}` : "/perfil/editar"} className={styles.profileWidgetBtn}>
                <div className={styles.profileWidget}>
                  <div className={`${styles.profileAvatar} ${!usuario?.avatarUrl ? styles.profileAvatarFallback : ''}`}>
                    {usuario?.avatarUrl
                      ? <img
                        src={usuario?.avatarUrl}
                        alt="avatar"
                        className={styles.avatarImg}
                      />
                      : (usuario?.nombreDisplay?.[0] || 'U').toUpperCase()
                    }
                    {!!(usuario as Record<string, unknown>)?.marcoUrl && (
                      <img src={(usuario as Record<string, unknown>).marcoUrl as string} alt="" className={styles.marcoOverlayNav} />
                    )}
                  </div>
                  <div className={styles.profileMeta}>
                    <p className={styles.profileName} style={{ display: 'flex', alignItems: 'center' }}>
                      {usuario?.username ? `@${usuario.username}` : 'Mi perfil'}
                      {!!(usuario as Record<string, unknown>)?.logroDestacado && (
                        <span 
                          style={{ display: 'inline-flex', alignItems: 'center', marginLeft: '6px', verticalAlign: 'middle', width: 16, height: 16 }}
                          title={((usuario as Record<string, unknown>).logroDestacado as { nombre: string }).nombre}
                          dangerouslySetInnerHTML={{ __html: sanitizeLogroSvg(getPixelSvgForLogro((usuario as Record<string, unknown>).logroDestacado as { id?: string; nombre?: string; icono?: string })) }}
                        />
                      )}
                    </p>
                  </div>
                </div>
              </Link>

              {/* Dropdown Menu */}
              <div className={styles.profileDropdown}>
                <Link to={usuario?.username ? `/perfil/${usuario?.username}` : "/perfil/editar"} className={styles.dropdownItem}>
                  Ver perfil
                </Link>
                <Link to="/perfil/editar" className={styles.dropdownItem}>
                  Editar perfil
                </Link>
                <Link to="/configuracion" className={styles.dropdownItem}>
                  Configuración
                </Link>
                {usuario?.rol === 'ADMIN' && (
                  <>
                    <div className={styles.dropdownDivider}></div>
                    <Link to="/admin/moderacion" className={styles.dropdownItem}>Panel de Moderación</Link>
                    <Link to="/admin/merchandising" className={styles.dropdownItem}>Panel de Merchandising</Link>
                  </>
                )}
                <div className={styles.dropdownDivider}></div>
                <button onClick={async () => {
                  sessionStorage.setItem('isLoggingOut', 'true')
                  await signOut()
                  navigate('/')
                }} className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`}>
                  Cerrar sesión
                </button>
              </div>
            </div>
          ) : !cargando ? (
            <div className={styles.authButtons}>
              <Link to="/auth" className={styles.btnLogin}>Entrar</Link>
              <Link to="/auth?register=true" className={styles.btnRegister}>Registrarse</Link>
            </div>
          ) : (
            <div style={{ width: 140 }}></div>
          )}
        </div>
      </div>
    </header>
  )
}
