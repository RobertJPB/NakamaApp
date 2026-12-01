import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Layout } from '../../../components/shared/Layout'
import { configuracionApi } from '../api'
import { useAuth } from '../../../hooks/useAuth'
import { useAuthStore } from '../../../store/authStore'
import styles from './ConfiguracionPage.module.css'
import { uploadToStorage, buildStoragePath } from '../../../lib/uploadToStorage'
import {
  FONDOS_PERFIL, MARCOS_PERFIL, MARCOS_PERFIL_DISPONIBLES, PREFIJO_FONDO, buscarMarcoPerfil, cosmeticoBloqueado, type Cosmetico,
} from '@nakama/shared'
import { FondoPerfil } from '../../cosmeticos/FondoPerfil'
import { MarcoPerfil } from '../../cosmeticos/MarcoPerfil'
import cosmeticos from '../../cosmeticos/cosmeticos.module.css'

const COLORES_BANNER = [
  // Oscuros
  '#1d3557', '#2b2d42', '#4a3f35', '#1e392a', '#3d2b38',
  // Medios
  '#506fe0', '#7434a3', '#d14981', '#da5b5b', '#8b5e34', '#46ba9f', '#e07a5f',
  // Claros
  '#a8dadc', '#f4a261', '#e9c46a', '#cdb4db', '#d8e2dc',
  
  // Gradients
  'linear-gradient(135deg, #f6d365 0%, #fda085 100%)', // Sunset
  'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)', // Mint Blue
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)', // Purple Pink
  'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)', // Soft Rose
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', // Neon Green
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', // Peach
  'linear-gradient(135deg, #30cfd0 0%, #330867 100%)', // Deep Space
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Plum Plate
  'linear-gradient(135deg, #ff0844 0%, #ffb199 100%)', // Blood Red
  'linear-gradient(135deg, #13547a 0%, #80d0c7 100%)', // Ocean
  'linear-gradient(135deg, #93a5cf 0%, #e4efe9 100%)', // Cloudy
  'linear-gradient(135deg, #2b5876 0%, #4e4376 100%)', // Twilight
  'linear-gradient(135deg, #09203f 0%, #537895 100%)', // Dark Knight
  'linear-gradient(135deg, #b224ef 0%, #7579ff 100%)', // Cyberpunk
  'linear-gradient(135deg, #16a085 0%, #f4d03f 100%)', // Green Gold

  // Imágenes Anime (Dibujadas)
  '/banners/anime2.png', // Sakura
  '/banners/anime4.png', // Countryside
]

/** Candado de los cosméticos de Nakama Plus; solo sale cuando están bloqueados (nunca en la beta) */
const EtiquetaPlus: React.FC = () => (
  <span className={styles.etiquetaPlus} title="Exclusivo de Nakama Plus">
    <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M6 10V7a6 6 0 1 1 12 0v3h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1h1Zm2 0h8V7a4 4 0 1 0-8 0v3Z" /></svg>
    PLUS
  </span>
)

/** Un marco retirado del catálogo (p. ej. Neón) pasa a "Sin marco": la API ya no lo acepta al guardar */
const marcoVigente = (id?: string | null) => (buscarMarcoPerfil(id) ? id! : '')

/** Las pegatinas antiguas son imágenes; cualquier otra cosa no se pinta como <img> */
const esPegatina = (url: string) => url.startsWith('/') || url.startsWith('http')

/** Silueta de tarjeta de perfil para enseñar los marcos (como en una tienda) */
const TarjetaEsqueleto: React.FC = () => (
  <div className={styles.esqueleto}>
    <div className={styles.esqueletoBanner} />
    <div className={styles.esqueletoAvatar} />
    <div className={styles.esqueletoLinea} style={{ width: '60%' }} />
    <div className={styles.esqueletoLinea} style={{ width: '40%' }} />
    <div className={styles.esqueletoLinea} style={{ width: '75%', marginTop: 10 }} />
  </div>
)

const OpcionCosmetico: React.FC<{
  cosmetico: Cosmetico
  esPremium: boolean
  seleccionado: boolean
  onElegir: () => void
  children: React.ReactNode
}> = ({ cosmetico, esPremium, seleccionado, onElegir, children }) => {
  const bloqueado = cosmeticoBloqueado(cosmetico, esPremium)
  return (
    <button
      type="button"
      className={`${styles.opcion} ${cosmeticos.animarAlPasar} ${seleccionado ? styles.opcionSeleccionada : ''} ${bloqueado ? styles.opcionBloqueada : ''}`}
      onClick={bloqueado ? undefined : onElegir}
      aria-disabled={bloqueado}
      aria-pressed={seleccionado}
      title={cosmetico.descripcion}
    >
      {children}
      <span className={styles.opcionNombre}>
        {cosmetico.nombre}
        {/* Mientras dure la beta no hay nada bloqueado y no se marca ninguno */}
        {bloqueado && <EtiquetaPlus />}
      </span>
    </button>
  )
}

export const ConfiguracionPage: React.FC = () => {
  const navigate = useNavigate()
  const { usuario: usuarioAuth, estaAutenticado, signOut } = useAuth()
  const setUsuario = useAuthStore(s => s.setUsuario)
  const queryClient = useQueryClient()
  const [guardando, setGuardando] = useState(false)
  const [exito, setExito]         = useState(false)
  const [error, setError]         = useState('')

  const [form, setForm] = useState({
    nombreDisplay: usuarioAuth?.nombreDisplay || '',
    username:      usuarioAuth?.username || '',
    bio:           usuarioAuth?.bio || '',
    sitioWeb:      usuarioAuth?.sitioWeb || '',
    avatarUrl:     usuarioAuth?.avatarUrl || '',
    bannerUrl:     usuarioAuth?.bannerUrl || '',
    marcoUrl:      usuarioAuth?.marcoUrl || '',
    marcoPerfil:   marcoVigente(usuarioAuth?.marcoPerfil),
    perfilPrivado:    usuarioAuth?.perfilPrivado ?? false,
    resenasPublicas:  usuarioAuth?.resenasPublicas ?? true,
    listasPublicas:   usuarioAuth?.listasPublicas ?? true,
  })

  // Para preview local de las imágenes
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null)
  const avatarRef = useRef<HTMLInputElement>(null)

  const { data, isLoading: cargando } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await configuracionApi.getMe()
      return res.data
    },
    enabled: estaAutenticado
  })

  useEffect(() => {
    if (data) {
      setForm({
        nombreDisplay:   data.nombreDisplay ?? '',
        username:        data.username      ?? '',
        bio:             data.bio           ?? '',
        sitioWeb:        data.sitioWeb      ?? '',
        avatarUrl:       data.avatarUrl     ?? '',
        bannerUrl:       data.bannerUrl     ?? '',
        marcoUrl:        data.marcoUrl      ?? '',
        marcoPerfil:     marcoVigente(data.marcoPerfil),
        perfilPrivado:   data.perfilPrivado  ?? false,
        resenasPublicas: data.resenasPublicas ?? true,
        listasPublicas:  data.listasPublicas  ?? true,
      })
      if (data.avatarUrl) setPreviewAvatar(data.avatarUrl)
    }
  }, [data])

  const handleFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    setPreview: (v: string) => void,
    setFile: (v: File | null) => void
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const guardarMutation = useMutation({
    mutationFn: async (formPayload: unknown) => {
      const { data } = await configuracionApi.actualizarMe(formPayload)
      return data
    },
    onSuccess: (data: Partial<typeof form>) => {
      setExito(true)
      if (usuarioAuth) {
        setUsuario({ ...usuarioAuth, ...data })
      }
      // Avatar, banner, marco y nombre salen en el perfil, el feed, las reseñas…: se marca
      // toda la caché como desactualizada para que se vean al momento sin recargar la página.
      queryClient.invalidateQueries()
      navigate(`/perfil/${data.username}`)
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { error?: string, message?: string } }, message?: string }
      const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || 'Error al guardar los cambios'
      setError(msg)
    }
  })

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!form.nombreDisplay.trim()) {
      setError('El nombre de visualización es obligatorio')
      return
    }
    if (!form.username.trim() || form.username.trim().length < 3) {
      setError('El username debe tener al menos 3 caracteres')
      return
    }

    setGuardando(true)
    setError('')
    setExito(false)
    try {
      let finalAvatarUrl = form.avatarUrl
      if (avatarFile && usuarioAuth?.id) {
        try {
          const path = buildStoragePath(usuarioAuth.id, 'avatar', avatarFile)
          finalAvatarUrl = await uploadToStorage('publicaciones', path, avatarFile)
        } catch {
          setError('No se pudo subir la imagen. El perfil se guardará sin cambiar la foto.')
        }
      }

      const formPayload = {
        ...form,
        avatarUrl: finalAvatarUrl
      }

      await guardarMutation.mutateAsync(formPayload)
    } finally {
      setGuardando(false)
    }
  }

  // Pantalla de carga eliminada para permitir carga optimista instantánea
  return (
    <Layout hideNav={!usuarioAuth?.username || !usuarioAuth?.nombreDisplay}>
      <div className={styles.page}>
        <div className={styles.container}>

          <div className={styles.pageHeader}>
            <h1 className={styles.pageTitle}>Configuración de perfil</h1>
            <p className={styles.pageSubtitle}>Personaliza cómo te ven los demás en Nakama</p>
          </div>

          {(!usuarioAuth?.username || !usuarioAuth?.nombreDisplay) && (
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '24px',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              fontSize: '14px',
              lineHeight: '1.5',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <p style={{ margin: 0 }}>¡Atención! Tu perfil no tiene un nombre de usuario asignado. Por favor, escribe un Username y un Nombre de visualización para poder continuar navegando por la aplicación.</p>
              <button 
                type="button" 
                onClick={async () => {
                  await signOut()
                  navigate('/auth')
                }}
                style={{ 
                  background: 'transparent', 
                  color: 'var(--color-acento)', 
                  border: 'none', 
                  cursor: 'pointer', 
                  textDecoration: 'underline',
                  alignSelf: 'flex-start',
                  padding: 0,
                  fontSize: '14px'
                }}>
                ¿Problemas? Cerrar sesión e intentar de nuevo
              </button>
            </div>
          )}

          <form onSubmit={guardar} className={styles.form} style={{ pointerEvents: cargando ? 'none' : 'auto', opacity: cargando ? 0.7 : 1, transition: 'opacity 0.2s' }}>
            {/* === AVATAR + NOMBRE === */}
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Foto y nombre</h2>

              <div className={styles.avatarRow}>
                <div role="button" tabIndex={0} className={styles.avatarWrap} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={() => avatarRef.current?.click()}>
                  {previewAvatar
                    ? <img src={previewAvatar} alt="Avatar" className={styles.avatarImg} />
                    : <div className={styles.avatarFallback}>
                        {(form.nombreDisplay?.[0] || form.username?.[0] || 'U').toUpperCase()}
                      </div>
                  }
                  <div className={styles.avatarOverlay}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                      <circle cx="12" cy="13" r="4"/>
                    </svg>
                  </div>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  ref={avatarRef}
                  className={styles.fileHidden}
                  onChange={e => handleFile(e, setPreviewAvatar, setAvatarFile)}
                />
                <div className={styles.avatarInfo}>
                  <p className={styles.avatarTip}>Haz clic en el avatar para cambiarlo</p>
                  <p className={styles.avatarHint}>PNG, JPG, GIF — Máx. 2MB</p>
                </div>
              </div>

              <div className={styles.fieldGrid}>
                <div className={styles.field}>
                  <label className={styles.label}>Nombre de visualización <span style={{ color: '#ff4757' }}>*</span></label>
                  <input
                    className={styles.input}
                    type="text"
                    placeholder="Tu nombre real o apodo"
                    value={form.nombreDisplay}
                    onChange={e => setForm(f => ({ ...f, nombreDisplay: e.target.value }))}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Username <span style={{ color: '#ff4757' }}>*</span> <span className={styles.labelNote}>(único, sin espacios)</span></label>
                  <div className={styles.inputWithPrefix}>
                    <span className={styles.inputPrefix}>@</span>
                    <input
                      className={`${styles.input} ${styles.inputPrefixed}`}
                      type="text"
                      placeholder="mi_username"
                      value={form.username}
                      onChange={e => setForm(f => ({ ...f, username: e.target.value.replace(/[^a-z0-9_]/gi, '').toLowerCase() }))}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* === APARIENCIA: vista previa, fondos y marcos === */}
            <section className={styles.section}>
              <div className={styles.aparienciaCabecera}>
                <div>
                  <h2 className={styles.sectionTitle}>Apariencia del perfil</h2>
                  <p className={styles.sectionDesc}>
                    {MARCOS_PERFIL_DISPONIBLES ? 'Elige un fondo para la cabecera y un marco para tu tarjeta' : 'Elige un fondo para la cabecera de tu perfil'}
                  </p>
                </div>
              </div>

              {/* Vista previa en vivo */}
              <div className={styles.vistaPrevia}>
                <MarcoPerfil id={form.marcoPerfil} escala={12} discreto>
                  <div className={styles.previaTarjeta}>
                    <FondoPerfil valor={form.bannerUrl} className={styles.previaBanner} posicion="center 20%" />
                    <div className={styles.previaCuerpo}>
                      <div className={styles.previaAvatar}>
                        {previewAvatar
                          ? <img src={previewAvatar} alt="" />
                          : <span>{(form.nombreDisplay?.[0] || form.username?.[0] || 'U').toUpperCase()}</span>}
                        {esPegatina(form.marcoUrl) && <img src={form.marcoUrl} alt="" className={styles.previaPegatina} />}
                      </div>
                      <strong className={styles.previaNombre}>{form.nombreDisplay || 'Tu nombre'}</strong>
                      <span className={styles.previaUsername}>@{form.username || 'username'}</span>
                      {form.bio && <p className={styles.previaBio}>{form.bio}</p>}
                    </div>
                  </div>
                </MarcoPerfil>
              </div>

              <h3 className={styles.subTitulo}>Fondos</h3>
              <div className={styles.fondosGrid}>
                {FONDOS_PERFIL.map(f => {
                  const valor = PREFIJO_FONDO + f.id
                  return (
                    <OpcionCosmetico
                      key={f.id} cosmetico={f} esPremium={!!usuarioAuth?.esPremium}
                      seleccionado={form.bannerUrl === valor}
                      onElegir={() => setForm(prev => ({ ...prev, bannerUrl: valor }))}
                    >
                      <FondoPerfil valor={valor} className={styles.fondoMiniatura} quieto />
                    </OpcionCosmetico>
                  )
                })}
              </div>

              <p className={styles.subTituloSuave}>O un color liso, degradado o ilustración</p>
              <div className={styles.bannerRow}>
                {COLORES_BANNER.map(color => (
                  <div role="button" tabIndex={0}
                    key={color}
                    aria-label="Elegir este color de banner"
                    className={styles.bannerSwatch}
                    onClick={() => setForm(f => ({ ...f, bannerUrl: color }))}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setForm(f => ({ ...f, bannerUrl: color })) } }}
                    style={{
                      background: (color.startsWith('/') || color.startsWith('http')) ? `url('${color}') center / cover no-repeat` : color,
                      border: form.bannerUrl === color ? '3px solid var(--color-acento)' : '1px solid var(--color-borde)',
                      boxShadow: form.bannerUrl === color ? '0 0 0 2px rgba(255, 164, 27, 0.3)' : 'none'
                    }}
                  />
                ))}
              </div>

              <h3 className={styles.subTitulo}>Marcos</h3>
              <div className={styles.marcosPerfilGrid}>
                <button type="button"
                  className={`${styles.opcion} ${form.marcoPerfil === '' || !MARCOS_PERFIL_DISPONIBLES ? styles.opcionSeleccionada : ''}`}
                  onClick={() => setForm(f => ({ ...f, marcoPerfil: '' }))}
                >
                  <div className={styles.marcoMiniaturaZona}>
                    <TarjetaEsqueleto />
                  </div>
                  <span className={styles.opcionNombre}>Sin marco</span>
                </button>
                {/* Aún no están listos: candado y sin enseñar el dibujo */}
                {!MARCOS_PERFIL_DISPONIBLES && MARCOS_PERFIL.map(m => (
                  <div key={m.id} className={`${styles.opcion} ${styles.opcionBloqueada}`} aria-disabled title="Próximamente">
                    <div className={`${styles.marcoMiniaturaZona} ${styles.marcoCerrado}`}>
                      <TarjetaEsqueleto />
                      <span className={styles.candadoMarco}>
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M6 10V7a6 6 0 1 1 12 0v3h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1h1Zm2 0h8V7a4 4 0 1 0-8 0v3Z" /></svg>
                        Próximamente
                      </span>
                    </div>
                    <span className={styles.opcionNombre}>{m.nombre}</span>
                  </div>
                ))}
                {MARCOS_PERFIL_DISPONIBLES && MARCOS_PERFIL.map(m => (
                  <OpcionCosmetico
                    key={m.id} cosmetico={m} esPremium={!!usuarioAuth?.esPremium}
                    seleccionado={form.marcoPerfil === m.id}
                    onElegir={() => setForm(f => ({ ...f, marcoPerfil: m.id }))}
                  >
                    <div className={styles.marcoMiniaturaZona}>
                      <MarcoPerfil id={m.id} escala={8} quieto discreto>
                        <TarjetaEsqueleto />
                      </MarcoPerfil>
                    </div>
                  </OpcionCosmetico>
                ))}
              </div>
            </section>

            {/* === PEGATINA DEL AVATAR === */}
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Pegatina del avatar</h2>
              <p className={styles.sectionDesc}>Un detalle en la esquina de tu foto que se ve en el feed y en las reseñas</p>

              <div className={styles.marcosGrid}>
                <div role="button" tabIndex={0} 
                  className={`${styles.marcoItem} ${form.marcoUrl === '' ? styles.marcoSeleccionado : ''}`}
                  onClick={() => setForm(f => ({ ...f, marcoUrl: '' }))}
                >
                  <div className={styles.marcoNone}>Ninguna</div>
                </div>
                {Array.from({length: 13}, (_, i) => i + 1).map(i => {
                  const url = `/marcos/marco${i}.png`
                  return (
                    <div role="button" tabIndex={0} 
                      key={i}
                      className={`${styles.marcoItem} ${form.marcoUrl === url ? styles.marcoSeleccionado : ''}`}
                      onClick={() => setForm(f => ({ ...f, marcoUrl: url }))}
                    >
                      <img src={url} alt={`Pegatina ${i}`} className={styles.marcoImg} />
                    </div>
                  )
                })}
              </div>
            </section>

            {/* === BIO Y SITIO === */}
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Sobre ti</h2>

              <div className={styles.field}>
                <label className={styles.label}>Biografía</label>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  placeholder="Cuéntanos algo sobre ti y tus animes favoritos..."
                  value={form.bio}
                  maxLength={500}
                  onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                />
                <p className={styles.charCount}>{form.bio.length}/500</p>
              </div>
            </section>

{/* Privacidad movida a /configuracion */}

            {/* === BOTONES === */}
            {error  && <p className={styles.errorMsg}>{error}</p>}
            {exito  && <p className={styles.exitoMsg}>Perfil actualizado correctamente</p>}

            <div className={styles.actions}>
              <Link to="/" className={styles.btnCancel}>Cancelar</Link>
              <button type="submit" className={styles.btnSave} disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>

          </form>
        </div>
      </div>
    </Layout>
  )
}
