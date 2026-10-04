import React, { useState } from 'react'
import { useParams, Link }           from 'react-router-dom'
import { Layout }              from '../../../components/shared/Layout'
import { PublicacionCard }     from '../components/PublicacionCard'
import { NuevaPublicacion }    from '../components/NuevaPublicacion'
import { CrearComunidadModal } from '../components/CrearComunidadModal'
import { ComunidadMiembrosModal } from '../components/ComunidadMiembrosModal'
import { useComunidades, useComunidadDetalle } from '../../../hooks/useComunidad'
import { useAuth }             from '../../../hooks/useAuth'
import { Users, Calendar, MoreVertical, Search, Lock, Share2 }     from 'lucide-react'
import styles                  from './ComunidadPage.module.css'

const TIPOS = [
  { valor: '',         label: 'Todas' },
  { valor: 'anime',    label: 'Anime' },
  { valor: 'genero',   label: 'Género' },
  { valor: 'temporada',label: 'Temporada' },
]

// Vista: listado de comunidades
const ListaComunidades: React.FC = () => {
  const [tipo, setTipo] = useState('')
  const { comunidades, cargando, recargar } = useComunidades(tipo || undefined)
  const { estaAutenticado } = useAuth()
  const [modalAbierto, setModalAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')

  const comunidadesFiltradas = comunidades.filter((c: { nombre: string, descripcion?: string }) => 
    c.nombre.toLowerCase().includes(busqueda.toLowerCase()) || 
    (c.descripcion && c.descripcion.toLowerCase().includes(busqueda.toLowerCase()))
  )

  return (
    <div className={styles.listaWrap}>
      <div className={styles.premiumHeader}>

        {estaAutenticado && (
          <button className={styles.btnCrearPremium} onClick={() => setModalAbierto(true)}>
            <Users size={16} /> Crear nueva comunidad
          </button>
        )}
      </div>

      {modalAbierto && (
        <CrearComunidadModal 
          onClose={() => setModalAbierto(false)} 
          onCreated={() => {
            recargar()
          }}
        />
      )}

      {/* Filtro de tipo */}
      <div className={styles.filtros}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', flex: 1 }}>
          {TIPOS.map(t => (
            <button
              key={t.valor}
              className={`${styles.filtro} ${tipo === t.valor ? styles.filtroActivo : ''}`}
              onClick={() => setTipo(t.valor)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ position: 'relative', minWidth: '250px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-texto-muted)' }} />
          <input 
            type="text" 
            placeholder="Buscar comunidad..." 
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)', color: '#fff' }}
          />
        </div>
      </div>

      {/* Grid de comunidades */}
      {cargando ? (
        <div className={styles.grid}>
          {Array.from({ length: 9 }).map((_, i) => <div key={i} className={styles.skeleton} />)}
        </div>
      ) : comunidadesFiltradas.length === 0 ? (
        <div className={styles.vacio}>
          <p>No se encontraron comunidades.</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {comunidadesFiltradas.map((c: { id: string, bannerUrl?: string, nombre: string, descripcion?: string, miembrosAvatares?: string[], totalMiembros?: number, esPrivada?: boolean }) => (
            <Link key={c.id} to={`/comunidades/${c.id}`} className={styles.comunidadCard}>
              <div className={styles.cardBanner}>
                {c.bannerUrl
                  ? <img src={c.bannerUrl} alt="" />
                  : <div className={styles.cardBannerDefault} />
                }
                <div className={styles.bannerGradient} />
                {c.esPrivada && (
                  <span style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(0,0,0,0.7)', color: '#ffb347', padding: '4px 8px', borderRadius: 12, fontSize: '0.75rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 4, backdropFilter: 'blur(4px)' }}>
                    <Lock size={12} /> Privada
                  </span>
                )}
              </div>
              <div className={styles.cardInfo}>
                <h3 className={styles.cardNombre}>{c.nombre}</h3>
                <div className={styles.cardMeta}>
                  <div className={styles.avatarGroup}>
                    {c.miembrosAvatares && c.miembrosAvatares.length > 0 ? (
                      c.miembrosAvatares.slice(0, 3).map((avatar: string, index: number) => (
                        <img key={index} src={avatar} className={styles.miniAvatarImg} alt="Miembro" />
                      ))
                    ) : (
                      <>
                        <div className={styles.miniAvatar} style={{ background: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' }} />
                        <div className={styles.miniAvatar} style={{ background: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)' }} />
                        <div className={styles.miniAvatar} style={{ background: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)' }} />
                      </>
                    )}
                  </div>
                  <span className={styles.cardMiembros}>
                    {c.totalMiembros} miembros
                  </span>
                </div>
                {c.descripcion && (
                  <p className={styles.cardDesc}>{c.descripcion}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

// Vista: detalle de una comunidad
const DetalleComunidad: React.FC<{ id: string }> = ({ id }) => {
  const [seccion, setSeccion] = useState<string>('')
  const { comunidad, publicaciones, miembros, solicitudes, estadoMembresia, cargando, publicar, unirse, responderSolicitud, salir, votar, expulsar, cambiarRol, eliminarPublicacion } = useComunidadDetalle(id, seccion)
  const { usuario, estaAutenticado } = useAuth()
  const [modalMiembrosAbierto, setModalMiembrosAbierto] = useState(false)
  const [modalEditarAbierto, setModalEditarAbierto] = useState(false)
  const [menuOpcionesAbierto, setMenuOpcionesAbierto] = useState(false)
  const [copiado, setCopiado] = useState(false)

  const hasInvite = new URLSearchParams(window.location.search).get('invite') === 'true'

  const miRol = miembros.find((m: { usuario: { id: string }, rol?: string }) => m.usuario.id === usuario?.id)?.rol || estadoMembresia.miRol || null
  const esMiembro = estadoMembresia.esMiembro || miRol !== null
  const solicitudPendiente = estadoMembresia.solicitudPendiente

  const handleUnirse = async () => {
    await unirse(hasInvite)
  }

  const handleSalir = async () => {
    await salir()
  }

  const handleCompartirInvitacion = () => {
    const inviteUrl = `${window.location.origin}/comunidades/${id}?invite=true`
    if (navigator.clipboard) {
      navigator.clipboard.writeText(inviteUrl)
    }
    setCopiado(true)
    setTimeout(() => setCopiado(false), 3000)
    setMenuOpcionesAbierto(false)
  }

  if (cargando && !comunidad) return (
    <div className={styles.detalleWrap}>
      <div className={styles.detalleBanner} style={{ background: 'var(--color-surface-2)', animation: 'pulse 1.5s infinite', marginTop: 'var(--space-8)' }} />
      <div className={styles.detalleHeader}>
        <div className={styles.detalleAvatar} style={{ background: 'var(--color-surface-3)', animation: 'pulse 1.5s infinite', border: '4px solid var(--color-bg)' }} />
        <div className={styles.detalleInfo}>
          <div style={{ height: 40, width: '40%', background: 'var(--color-surface-2)', borderRadius: 4, animation: 'pulse 1.5s infinite' }} />
          <div style={{ height: 20, width: '20%', background: 'var(--color-surface-2)', borderRadius: 4, animation: 'pulse 1.5s infinite', marginTop: 8 }} />
          <div style={{ height: 60, width: '70%', background: 'var(--color-surface-2)', borderRadius: 4, animation: 'pulse 1.5s infinite', marginTop: 16 }} />
        </div>
      </div>
      <div className={styles.detalleLayout}>
        <div className={styles.publicacionesCol}>
          <div style={{ height: 120, background: 'var(--color-surface-2)', borderRadius: 8, animation: 'pulse 1.5s infinite' }} />
          <div style={{ height: 200, background: 'var(--color-surface-2)', borderRadius: 8, animation: 'pulse 1.5s infinite' }} />
        </div>
        <div className={styles.detalleSidebar}>
          <div style={{ height: 200, background: 'var(--color-surface-2)', borderRadius: 8, animation: 'pulse 1.5s infinite' }} />
        </div>
      </div>
    </div>
  )
  if (!comunidad) return (
    <div className={styles.cargando}>Comunidad no encontrada.</div>
  )

  return (
    <div className={styles.detalleWrap}>
      {copiado && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, background: '#2ed573', color: '#fff', padding: '12px 20px', borderRadius: 8, fontWeight: 'bold', boxShadow: '0 4px 12px rgba(0,0,0,0.3)', zIndex: 9999, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Share2 size={16} /> ¡Enlace de invitación copiado al portapapeles!
        </div>
      )}

      {/* Banner de comunidad */}
      <div className={styles.detalleBanner}>
        {comunidad.bannerUrl
          ? <img src={comunidad.bannerUrl} alt="" className={styles.bannerImg} />
          : <div className={styles.bannerDefault} />
        }
        <div className={styles.bannerOverlay} />
      </div>

      {/* Header */}
      <div className={styles.detalleHeader}>
        {comunidad.imagenUrl && (
          <div className={styles.detalleAvatar}>
            <img src={comunidad.imagenUrl} alt={comunidad.nombre} />
          </div>
        )}
        <div className={styles.detalleInfo}>
          <div className={styles.detalleTop}>
            <div className={styles.detalleTopLeft}>
              <h1 className={styles.detalleNombre}>{comunidad.nombre}</h1>
              <div className={styles.detalleMeta}>
                {comunidad.referenciaTipo && comunidad.oficial && (
                  <span className={styles.oficial}>Oficial</span>
                )}
                {comunidad.referenciaTipo && !comunidad.oficial && (
                  <span className={styles.detalleTipo}>{comunidad.referenciaTipo}</span>
                )}
                {comunidad.esPrivada && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'rgba(255, 179, 71, 0.15)', color: '#ffb347', padding: '2px 8px', borderRadius: '12px', fontSize: '0.78rem', fontWeight: 600, border: '1px solid rgba(255, 179, 71, 0.3)' }}>
                    <Lock size={12} /> Privada
                  </span>
                )}
                <span 
                  className={styles.clickableMiembros} 
                  onClick={() => setModalMiembrosAbierto(true)}
                  title="Ver miembros"
                >
                  <Users size={14} style={{marginRight: 6}} /> {Math.max(0, comunidad.totalMiembros)} miembros
                </span>
              </div>
            </div>
            
            <div className={styles.detalleTopRight}>
              {!esMiembro && estaAutenticado && (
                <button 
                  className={styles.btnUnirse} 
                  onClick={handleUnirse}
                  disabled={solicitudPendiente}
                  style={{
                    opacity: solicitudPendiente ? 0.7 : 1,
                    cursor: solicitudPendiente ? 'default' : 'pointer',
                    background: solicitudPendiente ? 'var(--color-surface-3)' : undefined,
                    color: solicitudPendiente ? 'var(--color-texto-suave)' : undefined,
                  }}
                >
                  {solicitudPendiente
                    ? 'Solicitud Enviada'
                    : comunidad.esPrivada
                      ? (hasInvite ? 'Unirte con invitación' : 'Solicitar unirse')
                      : 'Unirse'}
                </button>
              )}
              {estaAutenticado && (
                <div style={{ position: 'relative' }}>
                  <button 
                    className={styles.btnOpciones} 
                    onClick={() => setMenuOpcionesAbierto(!menuOpcionesAbierto)}
                    title="Opciones de comunidad"
                  >
                    <MoreVertical size={20} />
                  </button>
                  {menuOpcionesAbierto && (
                    <div className={styles.opcionesMenu}>
                      <button onClick={handleCompartirInvitacion}>
                        <Share2 size={14} style={{ marginRight: 6 }} /> Copiar enlace de invitación
                      </button>
                      {(comunidad.creadoPor === usuario?.id || miRol === 'admin' || miRol === 'moderador') && (
                        <button onClick={() => { setModalMiembrosAbierto(true); setMenuOpcionesAbierto(false); }}>
                          <Users size={14} style={{ marginRight: 6 }} /> Ver miembros / solicitudes
                        </button>
                      )}
                      {comunidad.creadoPor === usuario?.id && (
                        <button onClick={() => { setModalEditarAbierto(true); setMenuOpcionesAbierto(false); }}>
                          Editar comunidad
                        </button>
                      )}
                      {esMiembro && (
                        <button onClick={() => { handleSalir(); setMenuOpcionesAbierto(false); }} style={{ color: '#ff4757' }}>
                          Salir de la comunidad
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          
          {comunidad.descripcion && (
            <p className={styles.detalleDesc} style={{ marginTop: 'var(--space-2)', marginBottom: 0 }}>
              {comunidad.descripcion}
            </p>
          )}
        </div>
      </div>

      {/* Layout: publicaciones + sidebar */}
      <div className={styles.detalleLayout}>
        <div className={styles.publicacionesCol}>
          {comunidad.esPrivada && !esMiembro ? (
            <div style={{ background: 'var(--color-surface-2)', borderRadius: 'var(--radius-lg)', padding: '40px 24px', textAlign: 'center', border: '1px solid var(--color-borde-suave)', margin: '16px 0' }}>
              <Lock size={48} style={{ color: '#ffb347', marginBottom: '16px' }} />
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-texto)', marginBottom: '8px' }}>Esta comunidad es privada</h3>
              <p style={{ color: 'var(--color-texto-suave)', maxWidth: '440px', margin: '0 auto 20px', fontSize: '0.95rem' }}>
                Las publicaciones y debates de esta comunidad solo están disponibles para sus miembros. Solicita acceso o únete a través de un enlace de invitación para participar.
              </p>
              {solicitudPendiente ? (
                <span style={{ background: 'var(--color-surface-3)', color: 'var(--color-texto-suave)', padding: '10px 20px', borderRadius: '8px', fontWeight: 600, display: 'inline-block' }}>
                  Tu solicitud está pendiente de aprobación por el líder
                </span>
              ) : estaAutenticado ? (
                <button className={styles.btnUnirse} onClick={handleUnirse}>
                  {hasInvite ? 'Aceptar invitación y unirse' : 'Solicitar unirse a la comunidad'}
                </button>
              ) : (
                <p style={{ color: 'var(--color-texto-suave)', fontSize: '0.9rem' }}>Debes iniciar sesión para solicitar acceso.</p>
              )}
            </div>
          ) : (
            <>
              {/* Tabs de Secciones */}
              <div className={styles.seccionesTabs}>
                {[{id: '', label: 'Todos'}, {id: 'Debate', label: 'Debates'}, {id: 'Teoría', label: 'Teorías'}, {id: 'Fanart', label: 'Fanarts'}].map(tab => (
                  <button 
                    key={tab.label}
                    className={`${styles.seccionTab} ${seccion === tab.id ? styles.seccionTabActiva : ''}`}
                    onClick={() => setSeccion(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Formulario nueva publicación */}
              {estaAutenticado && (
                <NuevaPublicacion key={seccion} onPublicar={publicar as unknown as (datos: { tipo: string; titulo?: string; contenido?: string; imagenUrl?: string; opciones?: string[]; resenaId?: string; seccion?: string }) => Promise<void>} usuarioAvatar={usuario?.avatarUrl || undefined} seccionActiva={seccion} />
              )}

              {/* Lista de publicaciones */}
              <div style={{ opacity: cargando ? 0.5 : 1, transition: 'opacity 0.2s', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {publicaciones.length === 0 ? (
                  <div className={styles.vacio}>
                    <p>No hay publicaciones aún.</p>
                    {estaAutenticado && (
                      <p className={styles.vacioSub}>¡Sé el primero en publicar!</p>
                    )}
                  </div>
                ) : (
                  publicaciones.map((p: { id: string, tipo?: string, contenido?: string, titulo?: string, opciones?: { id: string, texto?: string, votos?: number, imagenUrl?: string, votosUsuarios?: { usuarioId: string }[] }[], resena?: { contieneSpoiler?: boolean, anime?: { titulo?: string, imagenUrl?: string }, calificacion?: number }, resenaPersonaje?: { contieneSpoiler?: boolean, contenido?: string, personajeImagen?: string, personajeNombre?: string, calificacion?: number }, imagenUrl?: string, totalLikes?: number, totalComentarios?: number, comentarios?: unknown[], hasLiked?: boolean, usuario?: { id: string, username?: string, avatarUrl?: string, nombreDisplay?: string, logroDestacado?: unknown }, creadoEn: string, comunidad?: { nombre?: string }, comunidadId?: string }) => (
                    <PublicacionCard 
                      key={p.id} 
                      publicacion={p} 
                      onVotar={votar} 
                      miRol={miRol}
                      onEliminar={eliminarPublicacion}
                    />
                  ))
                )}
              </div>
            </>
          )}
        </div>

        {/* Sidebar info comunidad */}
        <aside className={styles.detalleSidebar}>
          <div className={styles.sideCard}>
            <h3 className={styles.sideTitle}>Acerca de</h3>
            <p className={styles.sideTexto}>{comunidad.descripcion ?? 'Sin descripción.'}</p>
            <button 
              className={styles.sideStat}
              style={{ width: '100%', background: 'none', border: 'none', borderBottom: '1px dashed var(--color-borde-suave)', cursor: 'pointer', fontFamily: 'inherit' }}
              onClick={() => setModalMiembrosAbierto(true)}
              onMouseOver={(e) => e.currentTarget.style.opacity = '0.7'}
              onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
              title="Ver todos los miembros"
            >
              <span style={{ display: 'flex', alignItems: 'center' }}><Users size={14} style={{marginRight: 6}} /> Miembros</span>
              <strong>{Math.max(0, comunidad.totalMiembros)}</strong>
            </button>
            <div className={styles.sideStat} style={{ marginTop: 'var(--space-3)' }}>
              <span><Calendar size={14} style={{marginRight: 6}} /> Creada</span>
              <strong>
                {new Date(comunidad.creadoEn).toLocaleDateString('es-DO', {
                  year: 'numeric', month: 'long'
                })}
              </strong>
            </div>
          </div>
        </aside>
      </div>

      <ComunidadMiembrosModal 
        isOpen={modalMiembrosAbierto} 
        onClose={() => setModalMiembrosAbierto(false)} 
        miembros={miembros} 
        solicitudes={solicitudes}
        miRol={miRol} 
        creadorId={comunidad?.creadoPor ?? null}
        onExpulsar={expulsar} 
        onCambiarRol={cambiarRol} 
        onResponderSolicitud={responderSolicitud}
      />

      {modalEditarAbierto && (
        <CrearComunidadModal 
          comunidadToEdit={comunidad}
          onClose={() => setModalEditarAbierto(false)} 
          onCreated={() => window.location.reload()}
        />
      )}
    </div>
  )
}

// Página principal: decide qué vista mostrar
export const ComunidadPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()

  return (
    <Layout>
      <div className={styles.wrap}>
        {id ? <DetalleComunidad id={id} /> : <ListaComunidades />}
      </div>
    </Layout>
  )
}
