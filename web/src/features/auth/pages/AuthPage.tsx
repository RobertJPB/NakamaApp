import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useAuth }         from '../../../hooks/useAuth'
import { isIOS }           from '../../../lib/capacitor'
import styles              from './AuthPage.module.css'
import toast from 'react-hot-toast'
import { showAuthRequiredToast } from '../../../lib/authToast'
import { TurnstileWidget } from '../../../components/shared/TurnstileWidget'
import { MuroPortadas } from '../../../components/shared/MuroPortadas'
import { ErrorAuth, mensajeErrorAuth } from '../../../lib/erroresAuth'

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Los errores de useAuth ya vienen en español (ErrorAuth); cualquier otro se traduce aquí
const textoError = (error: unknown) => (error instanceof ErrorAuth ? error.message : mensajeErrorAuth(error))

export const AuthPage: React.FC = () => {
  const { signIn, signUp, signInWithGoogle, signInWithApple, estaAutenticado, usuario } = useAuth()

  const loginApple = async () => {
    setError(''); setCargando(true)
    try {
      await signInWithApple()
    } catch (error: unknown) {
      setError(textoError(error))
      setCargando(false)
    }
  }
  const location = useLocation()
  const navigate = useNavigate()
  const messageFromState = location.state?.message
  const [searchParams] = useSearchParams()
  // /auth?modo=registro abre directamente el formulario de crear cuenta (desde la bienvenida)
  const [modo,     setModo]          = useState<'login' | 'registro'>(searchParams.get('modo') === 'registro' ? 'registro' : 'login')

  useEffect(() => {
    // Clear flag so it doesn't affect subsequent navigations
    sessionStorage.removeItem('isLoggingOut')
    
    if (messageFromState) {
      showAuthRequiredToast(messageFromState, 4000)
    }

    if (estaAutenticado && usuario) {
      // Check if user was created in the last 15 seconds (new Google sign up)
      const isNewUser = new Date().getTime() - new Date(usuario.creadoEn).getTime() < 15000;
      
      if (isNewUser) {
        navigate('/perfil/editar')
      } else {
        navigate('/')
      }
    }
  }, [estaAutenticado, usuario, navigate, messageFromState])
  const [email,    setEmail]         = useState('')
  const [password, setPassword]      = useState('')
  const [username, setUsername]      = useState('')
  const [nombre,   setNombre]        = useState('')
  const [error,    setError]         = useState('')
  const [cargando, setCargando]      = useState(false)
  const [aceptaTerminos, setAceptaTerminos] = useState(false)
  const [edadConfirmada, setEdadConfirmada] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)

  // Comprueba los campos antes de llamar a Supabase, para no mostrar sus errores en inglés
  const validar = (): string => {
    const correo = email.trim()
    if (modo === 'registro') {
      if (!nombre.trim()) return 'Escribe tu nombre.'
      if (username.trim().length < 3) return 'El username debe tener al menos 3 caracteres.'
      if (username.trim().length > 20) return 'El username no puede tener más de 20 caracteres.'
    }
    if (!correo) return 'Escribe tu correo electrónico.'
    if (!EMAIL_VALIDO.test(correo)) return 'Ese correo no es válido.'
    if (!password) return 'Escribe tu contraseña.'
    if (modo === 'registro' && password.length < 6) return 'La contraseña debe tener al menos 6 caracteres.'
    return ''
  }

  const enviar = async () => {
    const problema = validar()
    if (problema) { setError(problema); return }
    setError(''); setCargando(true)
    let exitoso = false
    try {
      if (modo === 'login') {
        await signIn(email.trim(), password)
        // No navegamos manualmente aquí para evitar race conditions.
        // El useEffect se encargará de redirigir cuando 'estaAutenticado' cambie.
        exitoso = true
      } else {
        if (!aceptaTerminos) {
          setError('Debes aceptar los Términos y Condiciones y la Política de Privacidad')
          setCargando(false)
          return
        }
        if (!edadConfirmada) {
          setError('Debes confirmar que tienes 13 años o más para registrarte')
          setCargando(false)
          return
        }
        if (import.meta.env.VITE_TURNSTILE_SITE_KEY && !captchaToken) {
          setError('Por favor completa la verificación de seguridad antibot')
          setCargando(false)
          return
        }
        await signUp(email.trim(), password, username.trim(), nombre.trim(), edadConfirmada, captchaToken || undefined)
        toast.success('¡Cuenta creada! Por favor revisa tu correo electrónico para verificar tu cuenta y luego inicia sesión.', { duration: 6000 })
        setModo('login')
        exitoso = true
      }
    } catch (error: unknown) {
      setError(textoError(error))
    } finally {
      if (!exitoso) {
        setCargando(false)
      } else if (modo === 'registro') {
        setCargando(false)
      }
    }
  }

  const loginGoogle = async () => {
    setError(''); setCargando(true)
    try {
      await signInWithGoogle()
    } catch (error: unknown) {
      setError(textoError(error))
      setCargando(false)
    }
  }

  if (estaAutenticado || cargando) {
    return (
      <div className={styles.cargandoPantalla} role="status" aria-live="polite">
        <div className={styles.cargandoMarca}>
          <img src="/nakama-cat.png" alt="" className={styles.cargandoGato} />
          <span className={styles.cargandoAro} aria-hidden="true" />
        </div>
        <p className={styles.cargandoTexto}>
          {modo === 'registro' && !estaAutenticado ? 'Creando tu cuenta…' : 'Iniciando sesión…'}
        </p>
      </div>
    )
  }

  return (
    <div className={`${styles.page} ${styles.split}`}>
      {/* Escritorio: presentación de Nakama a la izquierda y el formulario a la derecha */}
      <aside className={styles.lado}>
        <div className={styles.ladoMarca}>
          <img src="/nakama-cat.png" alt="" className={styles.ladoGato} />
          <span>Nakama</span>
        </div>
        <h1 className={styles.ladoTitulo}>
          Lleva la cuenta de tus animes y compártelos con tus <span>nakamas</span>.
        </h1>
        <MuroPortadas columnas={4} className={styles.ladoMuro} />
      </aside>

      <main className={styles.hero}>
        <div className={styles.heroPanel}>
          {messageFromState && (
            <p className={styles.authNoticeBanner}>{messageFromState}</p>
          )}
          <div className={styles.brand}>
            <span className={styles.logoTexto}>Nakama</span>
            <p className={styles.tagline}>Tu plataforma social de anime, manga y más</p>
          </div>
          <h2 className={styles.panelTitulo}>{modo === 'login' ? 'Entra en Nakama' : 'Crea tu cuenta'}</h2>

          <div className={styles.oauthSection} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              type="button"
              className={styles.googleBtn}
              onClick={loginGoogle}
              disabled={cargando}
            >
              <span className={styles.googleIcon}>
                <svg viewBox="0 0 533.5 544.3" aria-hidden="true">
                  <path fill="#4285F4" d="M533.5 278.4c0-17.4-1.6-34.1-4.7-50.4H272v95.5h146.9c-6.3 34.1-25.6 63-54.6 82.3v68.3h88.4c51.7-47.7 81.8-118 81.8-195.7z"/>
                  <path fill="#34A853" d="M272 544.3c73.7 0 135.6-24.4 180.8-66.3l-88.4-68.3c-24.6 16.5-56 26.2-92.4 26.2-71 0-131.3-47.9-152.8-112.3H29.4v70.4c45.4 90 139.5 150.3 242.6 150.3z"/>
                  <path fill="#FBBC05" d="M119.2 319.4c-10.4-31.4-10.4-65.4 0-96.8V152.2H29.4c-39.8 78.3-39.8 169.2 0 247.5l89.8-70.3z"/>
                  <path fill="#EA4335" d="M272 107.2c39 0 74.2 13.4 101.9 39.6l76.4-76.4C405.5 26.5 347.1 0 272 0 168.9 0 74.8 60.3 29.4 152.2l89.8 70.4C140.7 155.1 201 107.2 272 107.2z"/>
                </svg>
              </span>
              Continuar con Google
            </button>
            {isIOS() && (
              <button
                type="button"
                className={styles.googleBtn}
                style={{ background: '#000', color: '#fff', border: '1px solid #333' }}
                onClick={loginApple}
                disabled={cargando}
              >
                <span className={styles.googleIcon} style={{ filter: 'brightness(0) invert(1)' }}>
                  <svg viewBox="0 0 170 170" width="18" height="18" fill="currentColor" aria-hidden="true">
                    <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.34.13-9.14-1.9-14.4-6.1-3.69-3.04-7.69-7.85-12.01-14.44-6.19-9.35-11.11-19.78-14.77-31.31-3.66-11.53-5.49-22.37-5.49-32.53 0-14.88 3.74-27.1 11.21-36.65 7.48-9.55 16.9-14.39 28.27-14.52 4.45 0 9.47 1.14 15.06 3.42 5.59 2.28 9.53 3.42 11.83 3.42 1.9 0 5.92-1.18 12.05-3.54 6.13-2.36 11.36-3.46 15.69-3.3 10.15.51 18.66 4.19 25.53 11.05-9.13 5.52-13.62 13.33-13.47 23.42.15 7.87 3.12 14.67 8.91 20.4 5.79 5.73 12.78 8.87 20.97 9.42-2.18 6.35-4.99 12.63-8.43 18.84zm-30.82-99.21c0 6.6-2.4 12.82-7.2 17.65-4.8 4.83-10.74 7.54-17.82 8.13-.13-1.02-.2-1.91-.2-2.67 0-6.73 2.53-13.25 7.59-19.56 5.06-6.31 11.23-9.84 18.51-10.59.08.97.12 1.99.12 3.04z"/>
                  </svg>
                </span>
                Continuar con Apple
              </button>
            )}
            <div className={styles.divider}>
              <span>o</span>
            </div>
          </div>

          <div className={styles.toggle}>
            <button
              className={`${styles.toggleBtn} ${modo === 'login' ? styles.toggleActivo : ''}`}
              onClick={() => { setModo('login'); setError('') }}
            >
              Iniciar sesión
            </button>
            <button
              className={`${styles.toggleBtn} ${modo === 'registro' ? styles.toggleActivo : ''}`}
              onClick={() => { setModo('registro'); setError('') }}
            >
              Registrarse
            </button>
          </div>

          <div className={styles.campos}>
            {modo === 'registro' && (
              <>
                <input
                  className={styles.input} type="text"
                  placeholder="Nombre completo"
                  value={nombre} onChange={e => setNombre(e.target.value)}
                />
                <input
                  className={styles.input} type="text"
                  placeholder="Username"
                  value={username} onChange={e => setUsername(e.target.value)}
                />
              </>
            )}
            <input
              className={styles.input} type="email"
              placeholder="Correo electrónico"
              value={email} onChange={e => setEmail(e.target.value)}
            />
            <input
              className={styles.input} type="password"
              placeholder="Contraseña"
              value={password} onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && enviar()}
            />
            {modo === 'registro' && (
              <>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.85rem', color: 'var(--color-texto-secundario)', marginTop: '8px' }}>
                  <input 
                    type="checkbox" 
                    id="terminos" 
                    checked={aceptaTerminos} 
                    onChange={e => setAceptaTerminos(e.target.checked)} 
                    style={{ marginTop: '3px' }}
                  />
                  <label htmlFor="terminos" style={{ lineHeight: '1.4' }}>
                    Acepto los <Link to="/terminos" style={{ color: 'var(--color-acento)' }}>Términos y Condiciones</Link> y la <Link to="/privacidad" style={{ color: 'var(--color-acento)' }}>Política de Privacidad</Link>.
                  </label>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.85rem', color: 'var(--color-texto-secundario)', marginTop: '6px' }}>
                  <input 
                    type="checkbox" 
                    id="edad-confirmada" 
                    checked={edadConfirmada} 
                    onChange={e => setEdadConfirmada(e.target.checked)} 
                    style={{ marginTop: '3px' }}
                  />
                  <label htmlFor="edad-confirmada" style={{ lineHeight: '1.4' }}>
                    Confirmo que tengo 13 años o más.
                  </label>
                </div>
                <TurnstileWidget onVerify={(t) => setCaptchaToken(t)} onExpire={() => setCaptchaToken(null)} />
              </>
            )}
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <button type="button" className={styles.btn} onClick={enviar} disabled={cargando}>
            {cargando ? (modo === 'login' ? 'Iniciando sesión...' : 'Creando cuenta...') : modo === 'login' ? 'Entrar' : 'Crear cuenta'}
          </button>
        </div>
      </main>
    </div>
  )
}
