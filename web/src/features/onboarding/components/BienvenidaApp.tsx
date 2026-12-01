import React, { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bookmark, Compass, Star, Users, Trophy, PartyPopper, type LucideIcon } from 'lucide-react'
import { useAuth } from '../../../hooks/useAuth'
import { isNativePlatform } from '../../../lib/capacitor'
import { MuroPortadas } from '../../../components/shared/MuroPortadas'
import styles from './BienvenidaApp.module.css'

// Solo existen en la app móvil (Android/iOS). En la web está la franja de bienvenida de la portada.
const CLAVE_BIENVENIDA = 'nakama-bienvenida-app-vista'
const claveTutorial = (usuarioId: string) => `nakama-tutorial-visto-${usuarioId}`

const leer = (clave: string) => {
  try { return localStorage.getItem(clave) === '1' } catch { return false }
}
const guardar = (clave: string) => {
  try { localStorage.setItem(clave, '1') } catch { /* sin almacenamiento: se cierra solo esta vez */ }
}

/** En desarrollo, ?bienvenida=1 o ?tutorial=1 fuerzan cada pantalla para revisarla en el navegador */
const forzadaEnDev = (search: string, param: string) =>
  import.meta.env.DEV && new URLSearchParams(search).has(param)

/** Bloquea el scroll de la página de debajo mientras la pantalla está abierta */
function useBloquearScroll(activo: boolean) {
  useEffect(() => {
    if (!activo) return
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = anterior }
  }, [activo])
}

/* ─────────────────────────────────────────────────────────────
 * 1. Bienvenida: la primera vez que se abre la app, sin sesión.
 *    Ahora no se monta (en móvil se entra directo a la app); se
 *    deja por si vuelve a hacer falta.
 * ───────────────────────────────────────────────────────────── */
export const BienvenidaApp: React.FC = () => {
  const { estaAutenticado, cargando } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const forzada = forzadaEnDev(location.search, 'bienvenida')
  const [vista, setVista] = useState(() => leer(CLAVE_BIENVENIDA))

  const visible =
    forzada || (isNativePlatform() && !vista && !estaAutenticado && !cargando && !location.pathname.startsWith('/auth'))
  useBloquearScroll(visible)
  if (!visible) return null

  const terminar = (destino?: string) => {
    setVista(true)
    guardar(CLAVE_BIENVENIDA)
    if (destino) navigate(destino)
    else if (forzada) navigate(location.pathname, { replace: true })
  }

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Bienvenida a Nakama">
      <section className={`${styles.slide} ${styles.slideUnica}`}>
        <MuroPortadas columnas={3} className={styles.muro} />
        <div className={styles.contenido}>
          <img src="/nakama-cat.png" alt="" className={styles.gato} />
          <h1 className={styles.tituloGrande}>
            Tu anime, tus listas, tus <span>nakamas</span>
          </h1>
          <p className={styles.texto}>Guarda lo que ves, puntúa, escribe reseñas y comparte listas.</p>
        </div>
      </section>

      <div className={styles.pie}>
        <div className={styles.acciones}>
          <button type="button" className={styles.primario} onClick={() => terminar('/auth?modo=registro')}>
            Crear cuenta
          </button>
          <button type="button" className={styles.secundario} onClick={() => terminar('/auth')}>
            Ya tengo cuenta
          </button>
          <button type="button" className={styles.enlace} onClick={() => terminar()}>
            Explorar sin cuenta
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
 * 2. Tutorial: la primera vez que entras en la app con tu cuenta
 *    (después de registrarte o de iniciar sesión por primera vez)
 * ───────────────────────────────────────────────────────────── */
interface Funcion {
  icono: LucideIcon
  titulo: string
  texto: string
  etiquetas: string[]
}

// Una diapositiva por cada parte grande de Nakama
const FUNCIONES: Funcion[] = [
  {
    icono: Bookmark,
    titulo: 'Guarda todo lo que ves',
    texto: 'Marca lo que estás viendo, lo que quieres ver y lo que ya terminaste. Y crea tus propias listas.',
    etiquetas: ['Viendo', 'Por ver', 'Terminado'],
  },
  {
    icono: Compass,
    titulo: 'Descubre qué ver',
    texto: 'Estrenos de la temporada en el calendario, el ranking de la comunidad y listas según tu mood.',
    etiquetas: ['Calendario', 'Ranking', 'Descubrir'],
  },
  {
    icono: Star,
    titulo: 'Puntúa y opina',
    texto: 'Valora cada anime y escribe reseñas para ayudar a otros fans a decidir.',
    etiquetas: ['★ Notas', 'Reseñas'],
  },
  {
    icono: Users,
    titulo: 'Comparte con tus nakamas',
    texto: 'Sigue a otros fans, publica en el feed, únete a comunidades y guarda sus listas.',
    etiquetas: ['Feed', 'Comunidades', 'Listas'],
  },
  {
    icono: Trophy,
    titulo: 'Tier lists y ruleta',
    texto: 'Ordena tus favoritos en tier lists y deja que la ruleta elija tu próximo anime.',
    etiquetas: ['Tier list', 'Ruleta'],
  },
  {
    icono: PartyPopper,
    titulo: '¡Todo listo!',
    texto: 'Empieza buscando un anime que te guste y añádelo a tu lista.',
    etiquetas: [],
  },
]

// Mientras se completa el perfil o se está en la pantalla de entrar, el tutorial espera
const RUTAS_SIN_TUTORIAL = ['/auth', '/perfil/editar']

export const TutorialApp: React.FC = () => {
  const { usuario, cargando } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const forzado = forzadaEnDev(location.search, 'tutorial')
  const usuarioId = usuario?.id
  const [cerrado, setCerrado] = useState(false)
  const [indice, setIndice] = useState(0)
  const pista = useRef<HTMLDivElement>(null)
  const destino = useRef<number | null>(null)

  const perfilCompleto = !!usuario?.username && !!usuario?.nombreDisplay
  const visto = !!usuarioId && leer(claveTutorial(usuarioId))
  const visible =
    !cerrado &&
    (forzado ||
      (isNativePlatform() && !cargando && !!usuarioId && perfilCompleto && !visto &&
        !RUTAS_SIN_TUTORIAL.some(r => location.pathname.startsWith(r))))
  useBloquearScroll(visible)

  // Quien ya ha entrado con su cuenta no necesita la bienvenida de antes de iniciar sesión
  useEffect(() => {
    if (usuarioId && isNativePlatform()) guardar(CLAVE_BIENVENIDA)
  }, [usuarioId])

  if (!visible) return null

  const total = FUNCIONES.length
  const ultima = indice === total - 1

  // Con los botones el índice cambia al momento; el scroll suave solo acompaña.
  // Mientras ese scroll va de camino no se recalcula el índice, para no quedarse a medias.
  const irA = (i: number) => {
    const destinoFinal = Math.min(Math.max(i, 0), total - 1)
    destino.current = destinoFinal
    setIndice(destinoFinal)
    const el = pista.current
    if (el) el.scrollTo({ left: destinoFinal * el.clientWidth, behavior: 'smooth' })
  }

  const alDeslizar = () => {
    const el = pista.current
    if (!el) return
    const actual = Math.round(el.scrollLeft / el.clientWidth)
    if (destino.current !== null) {
      if (actual === destino.current) destino.current = null
      return
    }
    setIndice(actual)
  }

  const terminar = () => {
    setCerrado(true)
    if (usuarioId) guardar(claveTutorial(usuarioId))
    if (forzado) navigate(location.pathname, { replace: true })
  }

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Tutorial de Nakama">
      {!ultima && (
        <button type="button" className={styles.saltar} onClick={terminar}>
          Saltar
        </button>
      )}

      <div className={styles.pista} ref={pista} onScroll={alDeslizar}>
        {FUNCIONES.map((f, i) => {
          const Icono = f.icono
          return (
            <section key={f.titulo} className={styles.slide} aria-hidden={indice !== i}>
              <div className={styles.ilustracion}>
                <div className={styles.iconoHalo}>
                  <Icono size={56} strokeWidth={1.75} />
                </div>
                {f.etiquetas.length > 0 && (
                  <div className={styles.etiquetas}>
                    {f.etiquetas.map(e => <span key={e} className={styles.etiqueta}>{e}</span>)}
                  </div>
                )}
              </div>
              <div className={styles.contenido}>
                <h2 className={styles.titulo}>{f.titulo}</h2>
                <p className={styles.texto}>{f.texto}</p>
              </div>
            </section>
          )
        })}
      </div>

      <div className={styles.pie}>
        <div className={styles.puntos} aria-hidden="true">
          {FUNCIONES.map((f, i) => (
            <span key={f.titulo} className={`${styles.punto} ${i === indice ? styles.puntoActivo : ''}`} />
          ))}
        </div>
        <div className={styles.acciones}>
          <button type="button" className={styles.primario} onClick={ultima ? terminar : () => irA(indice + 1)}>
            {ultima ? 'Empezar a explorar' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>
  )
}
