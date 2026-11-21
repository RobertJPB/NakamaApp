import React, { useId, useLayoutEffect, useRef, useState } from 'react'
import type { IdMarcoPerfil } from '@nakama/shared'
import { Flor, PETALO, aleatorio } from './FondosAnimados'
import styles from './cosmeticos.module.css'

/**
 * Marco decorativo alrededor de una tarjeta de perfil (inspirado en los "frames" de Discord).
 *
 * Todo se mide en `em`: el tamaño de letra del marco (`escala`) hace de zoom, así el mismo
 * marco sirve para la cabecera del perfil y para las miniaturas del editor.
 */

type Pos = React.CSSProperties

/** `discreto`: solo el adorno principal (cabecera grande del perfil) */
type PropsAdornos = { uid: string; discreto?: boolean }

const Adorno: React.FC<{ style: Pos; viewBox: string; className?: string; children: React.ReactNode }> = ({
  style, viewBox, className, children,
}) => (
  <svg className={`${styles.adorno} ${className ?? ''}`} style={style} viewBox={viewBox} aria-hidden>
    {children}
  </svg>
)

/* ── Polvo de estrellas ─────────────────────────────────────────── */
const DESTELLO = 'M0 -10 C1 -2 2 -1 10 0 C2 1 1 2 0 10 C-1 2 -2 1 -10 0 C-2 -1 -1 -2 0 -10Z'
const Estrella: React.FC<{ style: Pos; retraso: number; color?: string }> = ({ style, retraso, color = '#fff' }) => (
  <Adorno style={style} viewBox="-12 -12 24 24" className={styles.estrellaBrillo}>
    <path d={DESTELLO} fill={color} className={styles.titila} style={{ animationDelay: `${retraso}s` }} />
  </Adorno>
)
/**
 * Constelaciones reales dibujadas sobre el borde. Coordenadas en `em` dentro de su caja
 * (x a la derecha, y hacia abajo); `brillo` es el tamaño del destello de cada estrella.
 */
interface Constelacion { estrellas: { x: number; y: number; brillo: number; color?: string }[]; lineas: [number, number][] }
const OSA_MAYOR: Constelacion = {
  // Alkaid, Mizar, Alioth, Megrez, Phecda, Merak, Dubhe
  estrellas: [
    { x: 0.3, y: 0.5, brillo: 0.9 }, { x: 1.9, y: 1, brillo: 1, color: '#d8c8ff' }, { x: 3.3, y: 1.3, brillo: 1.05 },
    { x: 4.7, y: 1.5, brillo: 0.7 }, { x: 5, y: 2.75, brillo: 0.85 }, { x: 7, y: 3, brillo: 0.95, color: '#ffe9a8' },
    { x: 7.5, y: 1.55, brillo: 1.1 },
  ],
  lineas: [[0, 1], [1, 2], [2, 3], [3, 6], [6, 5], [5, 4], [4, 3]],
}
const ORION: Constelacion = {
  // Meissa, Betelgeuse, Bellatrix, Alnitak, Alnilam, Mintaka, Saiph, Rigel
  estrellas: [
    { x: 1.5, y: 0.2, brillo: 0.6 }, { x: 0.3, y: 1, brillo: 1.15, color: '#ffc9a8' }, { x: 2.7, y: 1.2, brillo: 0.85 },
    { x: 1.05, y: 2.35, brillo: 0.8 }, { x: 1.5, y: 2.25, brillo: 0.85 }, { x: 1.95, y: 2.15, brillo: 0.8 },
    { x: 0.6, y: 3.7, brillo: 0.8 }, { x: 3, y: 3.5, brillo: 1.15, color: '#cfe3ff' },
  ],
  lineas: [[0, 1], [0, 2], [1, 3], [2, 5], [3, 4], [4, 5], [3, 6], [5, 7]],
}
const PLEYADES: Constelacion = {
  estrellas: [
    { x: 0.2, y: 0.4, brillo: 0.5 }, { x: 0.7, y: 0.1, brillo: 0.6 }, { x: 1.1, y: 0.5, brillo: 0.45 },
    { x: 0.6, y: 0.8, brillo: 0.55 }, { x: 1.3, y: 0.95, brillo: 0.4 }, { x: 0.15, y: 1, brillo: 0.4 },
  ],
  lineas: [],
}
const DibujoConstelacion: React.FC<{ c: Constelacion; style: Pos; ancho: number; alto: number; retraso: number }> = ({ c, style, ancho, alto, retraso }) => (
  <Adorno style={{ ...style, width: `${ancho}em`, height: `${alto}em` }} viewBox={`0 0 ${ancho * 10} ${alto * 10}`} className={styles.estrellaBrillo}>
    {c.lineas.map(([a, b]) => (
      <line key={`${a}-${b}`} x1={c.estrellas[a].x * 10} y1={c.estrellas[a].y * 10} x2={c.estrellas[b].x * 10} y2={c.estrellas[b].y * 10}
        stroke="rgba(226, 216, 255, 0.5)" strokeWidth={0.7} />
    ))}
    {c.estrellas.map(({ x, y, brillo, color }, i) => (
      <path key={i} d={DESTELLO} transform={`translate(${x * 10} ${y * 10}) scale(${brillo * 0.55})`} fill={color ?? '#fff'}
        className={styles.titila} style={{ animationDelay: `${retraso + i * 0.55}s` }} />
    ))}
  </Adorno>
)
/** Polvo brillante pegado al borde junto a las esquinas */
const POLVO = [
  { left: '1.5%', top: -0.5, r: 0.3 }, { left: '5%', top: -0.9, r: 0.2 }, { left: '12%', top: -0.4, r: 0.25 },
  { left: '18%', top: -0.7, r: 0.2 }, { left: '86%', top: -0.5, r: 0.25 }, { left: '93%', top: -0.9, r: 0.2 },
]
const Destellos: React.FC<PropsAdornos> = () => (
  <>
    <Estrella style={{ top: '-2.2em', left: '-2.2em', width: '4.2em', height: '4.2em' }} retraso={0} />
    <Estrella style={{ top: '-1.8em', right: '-1.8em', width: '3.4em', height: '3.4em' }} retraso={0.8} />
    <DibujoConstelacion c={OSA_MAYOR} style={{ left: '2.6em', top: '-3.7em' }} ancho={7.9} alto={3.4} retraso={0.2} />
    <DibujoConstelacion c={PLEYADES} style={{ left: '12em', top: '-2.4em' }} ancho={1.6} alto={1.3} retraso={1.1} />
    <DibujoConstelacion c={ORION} style={{ right: '2.4em', top: '-4.2em' }} ancho={3.4} alto={4} retraso={0.5} />
    {POLVO.map(({ left, top, r }, i) => (
      <span key={left} className={styles.polvo}
        style={{ left, top: `${top}em`, width: `${r}em`, height: `${r}em`, animationDelay: `${i * -0.45}s` }} />
    ))}
  </>
)

/* ── Sakura ─────────────────────────────────────────────────────── */
const RamaSakura: React.FC<{ style: Pos }> = ({ style }) => (
  <Adorno style={style} viewBox="0 0 170 100">
    <g stroke="#4a2533" strokeLinecap="round" fill="none">
      <path d="M2 6 C40 10 70 18 100 38 C120 52 140 52 165 60" strokeWidth={6} />
      <path d="M48 14 C52 36 46 56 58 80" strokeWidth={3.5} />
      <path d="M100 38 C112 24 126 20 140 12" strokeWidth={3} />
    </g>
    <Flor x={18} y={10} r={1.15} giro={10} />
    <Flor x={44} y={18} r={1.45} giro={40} color="#ffd6e6" />
    <Flor x={58} y={52} r={1.05} giro={5} />
    <Flor x={60} y={80} r={1.25} giro={60} color="#ffd6e6" />
    <Flor x={92} y={34} r={1.3} giro={20} />
    <Flor x={124} y={20} r={1.05} giro={50} color="#ffd6e6" />
    <Flor x={140} y={12} r={0.8} giro={15} />
    <Flor x={150} y={58} r={1.15} giro={33} />
    <ellipse cx={74} cy={28} rx={3} ry={4.5} fill="#f48fb1" transform="rotate(-30 74 28)" />
    <ellipse cx={112} cy={50} rx={3} ry={4.5} fill="#f48fb1" transform="rotate(40 112 50)" />
    <ellipse cx={30} cy={30} rx={2.6} ry={4} fill="#f48fb1" transform="rotate(20 30 30)" />
  </Adorno>
)
const Sakura: React.FC<PropsAdornos> = ({ discreto }) => (
  <>
    <RamaSakura style={{ top: '-1.6em', left: '-1.4em', width: '11em', height: '6.5em' }} />
    {!discreto && <RamaSakura style={{ bottom: '-1.6em', right: '-1.4em', width: '9em', height: '5.3em', transform: 'scale(-1)' }} />}
    {(discreto ? [10, 22, 34] : [12, 30, 47, 70, 84]).map((left, i) => (
      <Adorno key={i} style={{ left: `${left}%`, top: '0.5em', width: '1em', height: '1em', overflow: 'visible' }} viewBox="-8 -16 16 18" className={styles.petaloMarco}>
        <path d={PETALO} fill="#ffc2d8" style={{ animationDelay: `${i * -1.7}s` }} />
      </Adorno>
    ))}
  </>
)

/* ── Neko ───────────────────────────────────────────────────────── */
const Oreja: React.FC<{ style: Pos }> = ({ style }) => (
  <Adorno style={style} viewBox="0 0 60 52" className={styles.oreja}>
    <path d="M3 50 Q8 12 27 3 Q34 0 38 7 Q53 30 57 50Z" fill="#fff4ea" stroke="#f2b6c8" strokeWidth={2.5} strokeLinejoin="round" />
    <path d="M14 46 Q18 20 29 12 Q42 28 46 46Z" fill="#ffc1d6" />
    <path d="M24 30 Q27 26 30 30 M32 34 Q35 30 38 34" stroke="#f7a1bf" strokeWidth={1.4} fill="none" strokeLinecap="round" />
  </Adorno>
)
const Huella: React.FC<{ x: number; y: number; giro: number }> = ({ x, y, giro }) => (
  <g transform={`translate(${x} ${y}) rotate(${giro})`} fill="#ffc1d6" stroke="#f49bbd" strokeWidth={0.6}>
    <ellipse cx={0} cy={4} rx={6} ry={5} />
    <ellipse cx={-6.5} cy={-3} rx={2.3} ry={3} />
    <ellipse cx={-2.2} cy={-6.5} rx={2.3} ry={3} />
    <ellipse cx={2.2} cy={-6.5} rx={2.3} ry={3} />
    <ellipse cx={6.5} cy={-3} rx={2.3} ry={3} />
  </g>
)
const Neko: React.FC<PropsAdornos> = ({ discreto }) => (
  <>
    <Oreja style={{ top: '-2.6em', left: '1.2em', width: '4.4em', height: '3.8em', transform: 'rotate(-12deg)' }} />
    <Oreja style={{ top: '-2.6em', left: '7.8em', width: '4.4em', height: '3.8em', transform: 'rotate(12deg) scaleX(-1)' }} />
    {!discreto && <>
    {[{ left: '-1.8em' }, { right: '-1.8em', transform: 'scaleX(-1)' }].map((pos, i) => (
      <Adorno key={i} style={{ ...pos, top: '35%', width: '2.6em', height: '2em' }} viewBox="0 0 40 30">
        <g stroke="#fff4ea" strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.85}>
          <path d="M38 8 Q20 2 2 4" /><path d="M38 15 Q20 14 2 16" /><path d="M38 22 Q20 26 4 28" />
        </g>
      </Adorno>
    ))}
    <Adorno style={{ bottom: '-1.1em', right: '1em', width: '6em', height: '2.6em' }} viewBox="0 0 120 50">
      <Huella x={18} y={34} giro={-20} />
      <Huella x={52} y={18} giro={10} />
      <Huella x={86} y={30} giro={-10} />
    </Adorno>
    <Adorno style={{ top: '-0.9em', right: '1.4em', width: '2em', height: '2em' }} viewBox="-12 -12 24 24">
      <path d="M0 -8 C-4 -14 -12 -10 -9 -3 C-7 2 0 7 0 9 C0 7 7 2 9 -3 C12 -10 4 -14 0 -8Z" fill="#ff8fb5" stroke="#fff4ea" strokeWidth={1.5} className={styles.late} />
    </Adorno>
    </>}
  </>
)

/* ── Oni ────────────────────────────────────────────────────────── */
/**
 * Cuerno de oni: grueso en la base y curvado hacia fuera hasta una punta afilada de hueso,
 * color sangre oscuro, con anillos marcados, una grieta y un resplandor rojo.
 * La punta va hacia la derecha; el de la izquierda se refleja.
 */
const Cuerno: React.FC<{ uid: string; style: Pos }> = ({ uid, style }) => (
  <Adorno style={style} viewBox="0 0 60 100" className={styles.cuernoOni}>
    <path d="M8 100 C2 74 6 46 22 26 C32 13 46 5 58 1 C49 11 43 22 41 34 C38 50 42 72 46 100 Z"
      fill={`url(#${uid}cuerno)`} stroke="#160104" strokeWidth={1.4} strokeLinejoin="round" />
    {/* Filo claro en el lomo del cuerno */}
    <path d="M12 94 C8 72 12 50 25 32 C33 21 43 13 52 7" fill="none" stroke="#ff8a6a" strokeWidth={1.4} opacity={0.35} strokeLinecap="round" />
    {/* Anillos */}
    <g fill="none" strokeLinecap="round">
      <g stroke="#1a0204" strokeWidth={2.2} opacity={0.85}>
        <path d="M8 88 Q26 83 44 88" /><path d="M8 75 Q25 69 42 73" /><path d="M11 62 Q26 56 40 60" />
        <path d="M15 50 Q28 44 39 48" /><path d="M21 39 Q31 33 40 37" /><path d="M28 29 Q36 23 43 26" />
      </g>
      <g stroke="#ff7a5a" strokeWidth={1} opacity={0.4}>
        <path d="M9 85 Q26 80 43 85" /><path d="M9 72 Q25 66 41 70" /><path d="M12 59 Q26 53 40 57" /><path d="M16 47 Q28 41 39 45" />
      </g>
    </g>
    {/* Grieta */}
    <path d="M30 64 l3 5 l-2.5 4 l3.5 5 l-2 4" fill="none" stroke="#0a0102" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
  </Adorno>
)
/**
 * Shimenawa: cuerda sagrada de paja que cuelga un poco por el centro. Se dibuja en píxeles
 * reales (mide su ancho con ResizeObserver) para que el trenzado no se deforme al estirarse
 * por cabeceras de cualquier ancho. Las vueltas son óvalos en relieve a lo largo de la curva,
 * con fibras, flecos de paja en los extremos y papeles shide plegados colgando.
 */
const Shimenawa: React.FC<{ uid: string }> = ({ uid }) => {
  const ref = useRef<HTMLDivElement>(null)
  const [medida, setMedida] = useState<{ ancho: number; em: number } | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => setMedida({ ancho: el.clientWidth, em: parseFloat(getComputedStyle(el).fontSize) || 16 })
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={ref} className={styles.shimenawa}>
      {medida && medida.ancho > 0 && <CuerdaSvg uid={uid} {...medida} />}
    </div>
  )
}

const CuerdaSvg: React.FC<{ uid: string; ancho: number; em: number }> = ({ uid, ancho: w, em }) => {
  const grosor = 0.85 * em
  const y0 = 0.6 * em
  const caida = 0.55 * em
  // Curva cuadrática de un extremo a otro, con el punto medio `caida` más abajo
  const punto = (u: number) => ({ x: w * u, y: y0 + 4 * caida * u * (1 - u) })
  const angulo = (u: number) => (Math.atan2(4 * caida * (1 - 2 * u), w) * 180) / Math.PI
  const grosorEn = (u: number) => grosor * (0.72 + 0.33 * Math.sin(Math.PI * u))
  const camino = `M0 ${y0} Q${w / 2} ${y0 + 2 * caida} ${w} ${y0}`
  const paso = 0.36 * em
  const vueltas = Math.max(6, Math.round(w / paso))
  const r = aleatorio(17)
  const flecos = (lado: 1 | -1) => {
    const x0 = lado === 1 ? 0 : w
    return Array.from({ length: 7 }, (_, i) => {
      const dx = (i - 3) * 0.09 * em - lado * 0.1 * em
      const largo = (0.9 + r() * 0.6) * em
      return (
        <line key={`${lado}${i}`} x1={x0} y1={y0} x2={x0 + dx * 1.6} y2={y0 + largo}
          stroke={i % 2 ? '#c99e4f' : '#e8cd86'} strokeWidth={Math.max(1, 0.07 * em)} strokeLinecap="round" />
      )
    })
  }
  return (
    <svg className={styles.cuerdaSvg} width={w} height={4 * em} viewBox={`0 0 ${w} ${4 * em}`} aria-hidden>
      <defs>
        <radialGradient id={`${uid}paja`} cx="0.4" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#fbe9b4" />
          <stop offset="0.55" stopColor="#d6ae5e" />
          <stop offset="1" stopColor="#8f6626" />
        </radialGradient>
        <filter id={`${uid}sombraCuerda`} x="-5%" y="-50%" width="110%" height="200%">
          <feGaussianBlur stdDeviation={0.18 * em} />
        </filter>
      </defs>
      {/* Sombra sobre el banner */}
      <path d={camino} transform={`translate(0 ${0.3 * em})`} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth={grosor} strokeLinecap="round" filter={`url(#${uid}sombraCuerda)`} />
      {/* Alma de la cuerda (se ve entre vuelta y vuelta) */}
      <path d={camino} fill="none" stroke="#6e4b17" strokeWidth={grosor * 0.86} strokeLinecap="round" />
      {flecos(1)}
      {flecos(-1)}
      {/* Vueltas del trenzado */}
      {Array.from({ length: vueltas + 1 }, (_, i) => {
        const u = i / vueltas
        const { x, y } = punto(u)
        const g = grosorEn(u)
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${angulo(u) - 52})`}>
            <ellipse rx={g * 0.62} ry={g * 0.27} fill={`url(#${uid}paja)`} stroke="#6b4a16" strokeWidth={Math.max(0.6, 0.04 * em)} />
            <path d={`M${-g * 0.4} ${-g * 0.04} Q0 ${-g * 0.14} ${g * 0.42} ${-g * 0.02}`} fill="none" stroke="#fff3cc" strokeWidth={Math.max(0.5, 0.035 * em)} opacity={0.7} />
            {r() > 0.45 && (
              <path d={`M${-g * 0.25} ${g * 0.1} L${g * 0.2} ${g * 0.06}`} stroke="#5a3a0e" strokeWidth={Math.max(0.5, 0.03 * em)} opacity={0.6} />
            )}
          </g>
        )
      })}
      {/* Papeles shide plegados en zigzag colgando de la cuerda */}
      {[0.17, 0.39, 0.61, 0.83].map((u, i) => {
        const { x, y } = punto(u)
        const tramo = 0.62 * em
        const anchoPapel = 0.62 * em
        return (
          <g key={u} transform={`translate(${x - anchoPapel / 2} ${y + grosorEn(u) * 0.3})`}>
            <g className={styles.meceShide} style={{ animationDelay: `${i * -0.7}s` }}>
              {[0, 1, 2, 3].map((k) => {
                const dx = (k % 2) * 0.28 * em
                return (
                  <g key={k} transform={`translate(${dx} ${k * tramo})`}>
                    <rect width={anchoPapel} height={tramo * 1.02} fill="#fbf8f0" stroke="#cfc6b2" strokeWidth={Math.max(0.5, 0.03 * em)} />
                    <rect width={anchoPapel} height={tramo * 0.16} fill="#e2d9c4" />
                  </g>
                )
              })}
            </g>
          </g>
        )
      })}
    </svg>
  )
}

const Oni: React.FC<PropsAdornos> = ({ uid, discreto }) => (
  <>
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}cuerno`} x1="0.1" y1="1" x2="0.9" y2="0">
          <stop offset="0" stopColor="#24030a" />
          <stop offset="0.4" stopColor="#6d0a12" />
          <stop offset="0.75" stopColor="#b8423a" />
          <stop offset="1" stopColor="#f2e2c4" />
        </linearGradient>
      </defs>
    </svg>
    <Cuerno uid={uid} style={{ top: '-4.5em', left: '0.7em', width: '3.5em', height: '5.8em', transform: 'scaleX(-1)' }} />
    <Cuerno uid={uid} style={{ top: '-4.5em', right: '0.7em', width: '3.5em', height: '5.8em' }} />
    <Shimenawa uid={uid} />
    {/* Ofuda (talismán con sello); en la versión ligera sube para quedar junto al borde visible */}
    <Adorno style={{ right: '-1em', top: discreto ? '1.6em' : '38%', width: '2.2em', height: '5.4em', transform: 'rotate(8deg)' }} viewBox="0 0 30 74" className={styles.mece}>
      <rect x={2} y={2} width={26} height={70} rx={1.5} fill="#f6ecd2" stroke="#b9a676" strokeWidth={1} />
      <rect x={5} y={5} width={20} height={64} fill="none" stroke="#b3122e" strokeWidth={1.2} />
      <circle cx={15} cy={20} r={6.5} fill="none" stroke="#b3122e" strokeWidth={2} />
      <path d="M15 13.5 V26.5 M8.5 20 H21.5" stroke="#b3122e" strokeWidth={1.6} />
      <path d="M9 34 H21 M15 31 V60 M9 44 L21 40 M10 52 L20 50 M11 60 L19 64" stroke="#3a0408" strokeWidth={1.8} strokeLinecap="round" />
    </Adorno>
  </>
)

/* ── Gran ola ───────────────────────────────────────────────────── */
/**
 * Mar continuo apoyado en el borde de arriba, al estilo de la gran ola japonesa: una cresta
 * grande que se enrosca hacia delante (con el hueco oscuro del tubo), dos crestas menores
 * unidas por el mismo cuerpo de agua, garras de espuma en los filos y una franja de espuma
 * abajo, donde el agua toca el borde. El borde izquierdo del SVG coincide con la esquina.
 */
const CUERPO_MAR =
  'M0 100 L0 62 C6 34 30 10 62 6 C92 2 116 14 122 32 C126 44 118 54 108 52 C100 50 98 42 104 38 ' +
  'C108 36 112 40 110 44 C102 48 96 52 96 60 C96 70 108 76 124 78 ' +
  'C134 70 146 56 162 54 C178 52 188 60 186 70 C185 75 180 76 178 73 C178 70 181 69 183 70 C186 80 196 86 210 87 ' +
  'C218 82 228 76 238 76 C248 76 252 82 250 86 C249 88 246 88 246 86 C250 92 262 94 276 94 C286 94 294 96 300 100 Z'
/** Hueco del tubo bajo la cresta grande */
const HUECO_TUBO = 'M97 60 C97 50 103 45 110 45 C116 47 117 53 112 58 C107 64 99 66 97 60Z'
/** Garra de espuma (se gira según el filo de la ola) */
const GARRA = 'M0 0 c2 -6 7 -7 9 -3 c-3 0 -4 2 -3 4 c3 -2 6 -1 6 2 c-4 0 -6 2 -6 4 z'
const GARRAS: [number, number, number, number][] = [
  // x, y, giro, escala
  [48, 10, -25, 0.9], [60, 5, -5, 1], [73, 4, 8, 1.05], [86, 6, 22, 1.05], [98, 11, 38, 1], [108, 17, 52, 1],
  [116, 25, 70, 0.95], [121, 34, 92, 0.9], [119, 43, 125, 0.8],
  [154, 56, -8, 0.7], [165, 54, 12, 0.75], [175, 57, 40, 0.7], [182, 64, 80, 0.6],
  [233, 77, 0, 0.5], [242, 78, 35, 0.5],
]
const espuma = () => {
  const r = aleatorio(41)
  const fila = (y: number, radio: number, paso: number, color: string, k: string) =>
    Array.from({ length: Math.ceil(300 / paso) + 1 }, (_, i) => (
      <circle key={`${k}${i}`} cx={i * paso + (r() - 0.5) * 3} cy={y + (r() - 0.5) * 3} r={radio * (0.75 + r() * 0.5)} fill={color} />
    ))
  return (
    <g className={styles.espumaMar}>
      {fila(93, 6, 8, '#cfe3f5', 'a')}
      {fila(97, 5.5, 7, '#ffffff', 'b')}
      {Array.from({ length: 22 }, (_, i) => (
        <circle key={`c${i}`} cx={r() * 300} cy={80 + r() * 9} r={0.8 + r() * 1.6} fill="#ffffff" opacity={0.85} />
      ))}
    </g>
  )
}
const Mar: React.FC<{ uid: string; style: Pos; espejo?: boolean }> = ({ uid, style, espejo }) => (
  <Adorno style={{ ...style, transform: espejo ? 'scaleX(-1)' : undefined }} viewBox="0 0 300 100">
    <defs>
      <linearGradient id={`${uid}agua`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#3a7cc2" />
        <stop offset="0.45" stopColor="#1d5596" />
        <stop offset="1" stopColor="#0f3463" />
      </linearGradient>
      <clipPath id={`${uid}clip`}><path d={CUERPO_MAR} /></clipPath>
    </defs>
    <path d={CUERPO_MAR} fill={`url(#${uid}agua)`} />
    <path d={HUECO_TUBO} fill="#0b2546" />
    {/* Bandas claras y blancas que siguen la curva de la ola (recortadas al agua) */}
    <g clipPath={`url(#${uid}clip)`} fill="none" strokeLinecap="round">
      <g stroke="#8fc3ec" strokeWidth={2.6} opacity={0.9}>
        <path d="M5 82 C13 52 35 27 63 20 C86 15 104 23 111 34" />
        <path d="M13 95 C23 68 42 48 70 41 C87 37 98 42 102 50" />
        <path d="M140 80 C148 66 158 60 172 60" />
        <path d="M226 88 C232 82 238 80 244 81" />
      </g>
      <g stroke="#e9f4ff" strokeWidth={1.2} opacity={0.75}>
        <path d="M9 88 C18 60 38 38 66 31 C84 27 100 33 106 42" />
        <path d="M24 100 C32 82 48 66 74 61" />
      </g>
    </g>
    <path d={CUERPO_MAR} fill="none" stroke="#0b2546" strokeWidth={1.2} strokeLinejoin="round" />
    <g fill="#f7f3e6" stroke="#c9d8e8" strokeWidth={0.4}>
      {GARRAS.map(([x, y, giro, esc], i) => (
        <path key={i} d={GARRA} transform={`translate(${x} ${y}) rotate(${giro}) scale(${esc})`} />
      ))}
    </g>
    {/* Salpicaduras delante del tubo */}
    <g fill="#ffffff">
      <circle cx={128} cy={30} r={1.8} /><circle cx={133} cy={38} r={1.3} /><circle cx={130} cy={46} r={1} /><circle cx={126} cy={22} r={1.2} />
    </g>
    {espuma()}
  </Adorno>
)
const Olas: React.FC<PropsAdornos> = ({ uid }) => (
  <>
    <Adorno style={{ top: '-3.6em', right: '3.4em', width: '2.3em', height: '2.3em' }} viewBox="0 0 40 40">
      <circle cx={20} cy={20} r={16} fill="#d9363e" stroke="#f7f3e6" strokeWidth={2.2} />
    </Adorno>
    {/* Empiezan justo en la esquina de la tarjeta (sin salirse) y la base toca el borde */}
    <Mar uid={`${uid}i`} style={{ left: 0, top: '-3.8em', width: '12em', height: '4em' }} />
    <Mar uid={`${uid}d`} style={{ right: 0, top: '-1.75em', width: '5.7em', height: '1.9em' }} espejo />
  </>
)

const ADORNOS: Record<IdMarcoPerfil, React.FC<PropsAdornos>> = {
  estrellas: Destellos,
  sakura: Sakura,
  neko: Neko,
  oni: Oni,
  olas: Olas,
}

interface Props {
  id?: string | null
  /** Tamaño de letra del marco en px: hace de zoom de los adornos (16 en el perfil) */
  escala?: number
  /** Para las miniaturas: las animaciones solo corren al pasar el ratón */
  quieto?: boolean
  /**
   * Para la cabecera grande del perfil: borde fino que se desvanece hacia abajo, sin
   * resplandor ni tinte, y solo el adorno principal (el marco completo satura a ese tamaño)
   */
  discreto?: boolean
  className?: string
  children: React.ReactNode
}

export const MarcoPerfil: React.FC<Props> = ({ id, escala = 16, quieto, discreto, className, children }) => {
  const uid = useId().replace(/:/g, '')
  const Adornos = id ? ADORNOS[id as IdMarcoPerfil] : undefined
  if (!Adornos) return <>{children}</>
  return (
    <div
      className={`${styles.marco} ${styles[`marco_${id}`] ?? ''} ${quieto ? styles.quieto : ''} ${discreto ? styles.discreto : ''} ${className ?? ''}`}
      style={{ ['--escala' as string]: `${escala}px` }}
    >
      <div className={styles.interior}>{children}</div>
      <div className={styles.capaBorde} aria-hidden>
        <div className={styles.borde} />
      </div>
      {/* El tamaño de letra solo afecta a los adornos, no al contenido de la tarjeta */}
      <div className={styles.adornos} aria-hidden>
        <Adornos uid={uid} discreto={discreto} />
      </div>
    </div>
  )
}
