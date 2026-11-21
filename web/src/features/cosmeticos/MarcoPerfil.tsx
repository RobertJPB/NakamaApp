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

/* ── Dorado: pan de oro japonés ─────────────────────────────────── */
/**
 * Estilo de los biombos japoneses: nubes doradas (kumo) que nacen del borde, un abanico
 * sensu abierto en la esquina derecha con su borla y láminas de pan de oro que brillan.
 */
const DefsOro: React.FC<{ uid: string }> = ({ uid }) => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
    <defs>
      <linearGradient id={`${uid}oro`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff3c4" />
        <stop offset="0.35" stopColor="#f0c75a" />
        <stop offset="0.7" stopColor="#c9952e" />
        <stop offset="1" stopColor="#f6d77c" />
      </linearGradient>
      <linearGradient id={`${uid}oroOscuro`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e8b94a" />
        <stop offset="1" stopColor="#a8741a" />
      </linearGradient>
    </defs>
  </svg>
)
/** Nube japonesa: banda con el borde de arriba festoneado y espirales dentro */
const NubeOro: React.FC<{ uid: string; style: Pos }> = ({ uid, style }) => (
  <Adorno style={style} viewBox="0 0 200 44">
    <path
      d="M10 44 Q0 44 0 33 Q0 22 13 22 A14 14 0 0 1 39 15 A17 17 0 0 1 73 12 A12 12 0 0 1 97 17 A19 19 0 0 1 135 12 A13 13 0 0 1 161 17 A12 12 0 0 1 184 22 Q200 22 200 33 Q200 44 190 44 Z"
      fill={`url(#${uid}oro)`} stroke="#8a5a12" strokeWidth={1.3} strokeLinejoin="round"
    />
    <g fill="none" stroke="#a8741a" strokeWidth={1.4} strokeLinecap="round" opacity={0.85}>
      <path d="M26 30 c0 -6 8 -8 11 -3 c2 3 -1 6 -4 5" />
      <path d="M62 26 c0 -7 10 -9 13 -3 c2 4 -2 7 -5 5" />
      <path d="M112 26 c0 -7 10 -9 13 -3 c2 4 -2 7 -5 5" />
      <path d="M156 30 c0 -6 8 -8 11 -3 c2 3 -1 6 -4 5" />
      <path d="M8 38 H192" strokeWidth={1} opacity={0.6} />
    </g>
    <path d="M18 24 A14 14 0 0 1 38 17 M76 14 A12 12 0 0 1 95 19 M138 14 A13 13 0 0 1 158 19" fill="none" stroke="#fffbe6" strokeWidth={1.6} strokeLinecap="round" opacity={0.75} />
  </Adorno>
)
/** Abanico sensu abierto, con varillas, filo carmesí y borla colgando */
const AbanicoOro: React.FC<{ uid: string; style: Pos }> = ({ uid, style }) => {
  const R = 56
  const r = 13
  const p = (radio: number, grados: number) => {
    const a = (grados * Math.PI) / 180
    return `${(Math.cos(a) * radio).toFixed(2)} ${(-Math.sin(a) * radio).toFixed(2)}`
  }
  const pliegues = Array.from({ length: 8 }, (_, i) => 20 + i * 17.5)
  return (
    <Adorno style={style} viewBox="-62 -62 124 96">
      {pliegues.map((a, i) => (
        <path key={a}
          d={`M${p(r, a)} L${p(R, a)} A${R} ${R} 0 0 0 ${p(R, a + 17.5)} L${p(r, a + 17.5)} A${r} ${r} 0 0 1 ${p(r, a)} Z`}
          fill={i % 2 ? `url(#${uid}oroOscuro)` : `url(#${uid}oro)`} stroke="#8a5a12" strokeWidth={0.8} />
      ))}
      <path d={`M${p(R - 5, 20)} A${R - 5} ${R - 5} 0 0 0 ${p(R - 5, 160)}`} fill="none" stroke="#b3122e" strokeWidth={4} />
      <path d={`M${p(R - 5, 20)} A${R - 5} ${R - 5} 0 0 0 ${p(R - 5, 160)}`} fill="none" stroke="#ff8a7a" strokeWidth={1} opacity={0.6} />
      {/* Ola dorada pintada sobre el papel */}
      <path d={`M${p(30, 40)} Q${p(40, 70)} ${p(32, 90)} T${p(30, 140)}`} fill="none" stroke="#fff3c4" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
      {[20, 37.5, 55, 72.5, 90, 107.5, 125, 142.5, 160].map((a) => (
        <path key={a} d={`M0 0 L${p(r, a)}`} stroke="#5a3a0e" strokeWidth={1.6} />
      ))}
      <circle r={4} fill="#5a3a0e" />
      <circle r={1.8} fill="#f0c75a" />
      {/* Borla */}
      <path d="M0 4 C2 12 -2 18 0 24" fill="none" stroke="#b3122e" strokeWidth={1.8} />
      <circle cy={25} r={2.6} fill="#b3122e" />
      <path d="M-3 27 L-4.5 33 M-1.5 27.5 L-2 34 M0 28 L0 34.5 M1.5 27.5 L2 34 M3 27 L4.5 33" stroke="#d3283f" strokeWidth={1.2} strokeLinecap="round" />
    </Adorno>
  )
}
/** Láminas de pan de oro (cuadriláteros irregulares) que destellan */
const LAMINAS_ORO = [
  { left: '3%', top: -2.6, tam: 0.7, giro: 12 }, { left: '9%', top: -3.3, tam: 0.5, giro: -20 },
  { left: '15%', top: -1.9, tam: 0.6, giro: 35 }, { left: '21%', top: -2.8, tam: 0.4, giro: 5 },
  { left: '78%', top: -2.2, tam: 0.5, giro: -15 }, { left: '72%', top: -1.4, tam: 0.35, giro: 25 },
]
const Dorado: React.FC<PropsAdornos> = ({ uid }) => (
  <>
    <DefsOro uid={uid} />
    <NubeOro uid={uid} style={{ left: '3.4em', top: '-2.75em', width: '8em', height: '1.76em' }} />
    <NubeOro uid={uid} style={{ left: '-1.1em', top: '-1.8em', width: '11em', height: '2.42em' }} />
    <NubeOro uid={uid} style={{ right: '5.6em', top: '-1.25em', width: '6em', height: '1.32em' }} />
    <AbanicoOro uid={uid} style={{ right: '-1.4em', top: '-3.6em', width: '6.6em', height: '5.1em', transform: 'rotate(14deg)' }} />
    {LAMINAS_ORO.map(({ left, top, tam, giro }, i) => (
      <Adorno key={left} style={{ left, top: `${top}em`, width: `${tam}em`, height: `${tam}em`, transform: `rotate(${giro}deg)` }} viewBox="0 0 10 10" className={styles.laminaOro}>
        <path d="M1 2 L8 0.5 L9.5 7 L2.5 9.5 Z" fill={`url(#${uid}oro)`} style={{ animationDelay: `${i * -0.6}s` }} />
      </Adorno>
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

/* ── Fuego espiritual ───────────────────────────────────────────── */
/** Lengua de fuego asimétrica (base en y=100), con capas violeta, cian y núcleo blanco */
const LENGUA = 'M30 100 C10 92 4 74 12 58 C16 50 20 52 20 60 C24 48 18 36 26 22 C30 14 30 8 28 0 C40 12 46 26 42 40 C48 36 50 30 48 22 C58 36 60 58 52 76 C48 88 40 98 30 100Z'
const LenguaFuego: React.FC<{ x: number; escala: number; retraso: number; espejo?: boolean }> = ({ x, escala, retraso, espejo }) => (
  <g transform={`translate(${x} ${100 - 100 * escala}) scale(${espejo ? -escala : escala} ${escala})${espejo ? ' translate(-60 0)' : ''}`}>
    <g className={styles.lengua} style={{ animationDelay: `${retraso}s` }}>
      <path d={LENGUA} fill="#6a3cff" opacity={0.85} />
      <path d={LENGUA} fill="#38c8ff" transform="translate(9 28) scale(0.7)" />
      <path d={LENGUA} fill="#eafcff" transform="translate(17 55) scale(0.42)" />
    </g>
  </g>
)
/** Una llama suelta (en `em`): la base queda apoyada sobre el borde */
const Llama: React.FC<{ style: Pos; retraso: number; espejo?: boolean }> = ({ style, retraso, espejo }) => (
  <Adorno style={style} viewBox="0 0 60 100" className={styles.fogata}>
    <LenguaFuego x={0} escala={1} retraso={retraso} espejo={espejo} />
  </Adorno>
)

/**
 * Fuego asimétrico en forma de "L": una masa densa en la esquina de arriba a la izquierda
 * que cubre el borde superior hasta ~1/5 del ancho y baja por el lateral izquierdo hasta la
 * altura del avatar; a la derecha solo un grupo pequeño en la esquina que baja un poco.
 * El centro queda limpio. Posiciones en `em` desde cada esquina (salvo la franja de arriba,
 * que es un fondo repetido y no deja huecos).
 */
const ESQUINA_IZQ = Array.from({ length: 10 }, (_, k) => ({
  desde: k * 0.7,
  alto: 4.8 - k * 0.32,
  retraso: -((k * 0.53) % 1.4),
  espejo: k % 2 === 1,
}))
const ESQUINA_DER = Array.from({ length: 4 }, (_, k) => ({
  desde: k * 0.7,
  alto: 2.8 - k * 0.45,
  retraso: -((k * 0.61) % 1.4),
  espejo: k % 2 === 0,
}))
/** Lateral izquierdo: llamas apretadas que se apagan antes de llegar a la mitad */
const LATERAL_IZQ = [
  { top: -0.4, alto: 4.4 }, { top: 1.1, alto: 4 }, { top: 2.6, alto: 3.5 },
  { top: 4, alto: 2.9 }, { top: 5.2, alto: 2.2 }, { top: 6.2, alto: 1.5 },
]
const LATERAL_DER = [{ top: 0.2, alto: 2.4 }, { top: 1.7, alto: 1.6 }]
const BRASAS = [
  { left: '1%', retraso: 0 }, { left: '5%', retraso: -1.1 }, { left: '9%', retraso: -2.3 },
  { left: '14%', retraso: -0.6 }, { left: '97%', retraso: -1.7 },
]
const Llamas: React.FC<PropsAdornos> = () => (
  <>
    {/* Franja densa por el borde de arriba, solo en el primer quinto */}
    <div className={styles.bandaFuego} aria-hidden>
      <span className={styles.bandaFuegoAtras} />
      <span className={styles.bandaFuegoDelante} />
    </div>
    {ESQUINA_IZQ.map(({ desde, alto, retraso, espejo }, k) => (
      <Llama key={`i${k}`} retraso={retraso} espejo={espejo}
        style={{ left: `${desde - 1.1}em`, top: `${0.4 - alto}em`, width: `${alto * 0.6}em`, height: `${alto}em` }} />
    ))}
    {LATERAL_IZQ.map(({ top, alto }, k) => (
      <Llama key={`l${k}`} retraso={-0.3 - k * 0.37} espejo={k % 2 === 0}
        style={{ left: `${-0.15 - alto * 0.32}em`, top: `${top}em`, width: `${alto * 0.6}em`, height: `${alto}em` }} />
    ))}
    {ESQUINA_DER.map(({ desde, alto, retraso, espejo }, k) => (
      <Llama key={`d${k}`} retraso={retraso} espejo={espejo}
        style={{ right: `${desde - 0.8}em`, top: `${0.4 - alto}em`, width: `${alto * 0.6}em`, height: `${alto}em` }} />
    ))}
    {LATERAL_DER.map(({ top, alto }, k) => (
      <Llama key={`r${k}`} retraso={-0.5 - k * 0.41} espejo={k % 2 === 1}
        style={{ right: `${-0.15 - alto * 0.32}em`, top: `${top}em`, width: `${alto * 0.6}em`, height: `${alto}em` }} />
    ))}
    {BRASAS.map(({ left, retraso }) => (
      <Adorno key={left} style={{ left, top: '-2.8em', width: '0.5em', height: '2.4em' }} viewBox="0 0 10 48" className={styles.brasa}>
        <circle cx={5} cy={44} r={2.2} fill="#9fe6ff" style={{ animationDelay: `${retraso}s` }} />
      </Adorno>
    ))}
  </>
)

/* ── Oni ────────────────────────────────────────────────────────── */
const Cuerno: React.FC<{ uid: string; style: Pos }> = ({ uid, style }) => (
  <Adorno style={style} viewBox="0 0 40 62">
    <path d="M6 62 C4 40 10 18 32 2 C26 24 27 42 32 62Z" fill={`url(#${uid}cuerno)`} stroke="#3a0408" strokeWidth={1.2} />
    <g stroke="#7a0f18" strokeWidth={1.4} fill="none" opacity={0.7}>
      <path d="M7 50 Q18 47 30 50" /><path d="M8 38 Q18 34 28 37" /><path d="M11 26 Q19 22 27 24" />
    </g>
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
  const grosor = 1.45 * em
  const y0 = 0.85 * em
  const caida = 0.75 * em
  // Curva cuadrática de un extremo a otro, con el punto medio `caida` más abajo
  const punto = (u: number) => ({ x: w * u, y: y0 + 4 * caida * u * (1 - u) })
  const angulo = (u: number) => (Math.atan2(4 * caida * (1 - 2 * u), w) * 180) / Math.PI
  const grosorEn = (u: number) => grosor * (0.72 + 0.33 * Math.sin(Math.PI * u))
  const camino = `M0 ${y0} Q${w / 2} ${y0 + 2 * caida} ${w} ${y0}`
  const paso = 0.55 * em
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
        <linearGradient id={`${uid}cuerno`} x1="0" y1="1" x2="0.6" y2="0">
          <stop offset="0" stopColor="#c81d2a" />
          <stop offset="0.7" stopColor="#ff6a4d" />
          <stop offset="1" stopColor="#ffe6c9" />
        </linearGradient>
      </defs>
    </svg>
    <Cuerno uid={uid} style={{ top: '-3.4em', left: '1.6em', width: '2.4em', height: '3.8em', transform: 'scaleX(-1)' }} />
    <Cuerno uid={uid} style={{ top: '-3.4em', right: '1.6em', width: '2.4em', height: '3.8em' }} />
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
 * Mar continuo apoyado en el borde de arriba: un único cuerpo de agua con varias crestas
 * unidas (de mayor a menor alejándose de la esquina) y una franja de espuma blanca abajo,
 * justo donde el agua toca el borde. El SVG mide 15×5em; su base queda sobre el borde.
 */
const CUERPO_MAR =
  'M0 100 L0 55 C8 28 34 8 64 8 C86 8 100 22 96 36 C93 44 82 44 82 36 C82 30 88 28 92 31 ' +
  'C100 50 112 68 128 70 C138 56 152 40 168 40 C184 40 194 50 190 60 C188 66 180 66 180 60 ' +
  'C186 72 196 80 210 80 C218 70 228 62 238 62 C250 62 256 70 252 76 C250 80 246 80 246 77 ' +
  'C252 86 262 90 272 90 C280 86 286 84 292 86 L300 100 Z'
/** Garras de espuma en el filo de cada cresta */
const GARRAS: [number, number][] = [
  [40, 14], [52, 9], [64, 7], [76, 9], [86, 15], [93, 24],
  [150, 44], [161, 40], [172, 41], [182, 46],
  [226, 65], [236, 62], [245, 65],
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
      <linearGradient id={`${uid}agua`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2e6fb5" />
        <stop offset="0.6" stopColor="#1b4f8c" />
        <stop offset="1" stopColor="#123a68" />
      </linearGradient>
    </defs>
    <path d={CUERPO_MAR} fill={`url(#${uid}agua)`} />
    {/* Vetas claras que siguen la forma de las olas */}
    <g fill="none" stroke="#8fc3ec" strokeWidth={2} strokeLinecap="round" opacity={0.85}>
      <path d="M8 74 C18 44 38 24 62 20" />
      <path d="M16 88 C28 64 44 48 70 42" />
      <path d="M140 78 C150 62 160 54 174 52" />
      <path d="M222 84 C230 74 236 70 244 70" />
    </g>
    <g fill="#f7f3e6">
      {GARRAS.map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} q3 -7 7 -3 q-2 1 -2 4 q4 -3 6 1 q-6 2 -11 -2z`} />
      ))}
      <circle cx={84} cy={37} r={2.2} /><circle cx={182} cy={61} r={1.8} /><circle cx={248} cy={77} r={1.5} />
    </g>
    {espuma()}
  </Adorno>
)
const Olas: React.FC<PropsAdornos> = ({ uid }) => (
  <>
    <Adorno style={{ top: '-4.4em', right: '2.6em', width: '2.8em', height: '2.8em' }} viewBox="0 0 40 40">
      <circle cx={20} cy={20} r={16} fill="#d9363e" stroke="#f7f3e6" strokeWidth={2.2} />
    </Adorno>
    <Mar uid={`${uid}i`} style={{ left: '-1.2em', top: '-4.6em', width: '15em', height: '5em' }} />
    <Mar uid={`${uid}d`} style={{ right: '-1.2em', top: '-2.6em', width: '9em', height: '3em' }} espejo />
  </>
)

/* ── Tormenta ───────────────────────────────────────────────────── */
/** Nube de tormenta que se ilumina cuando cae el rayo */
const NubeTormenta: React.FC<{ uid: string; style: Pos; retraso: number }> = ({ uid, style, retraso }) => (
  <Adorno style={style} viewBox="0 0 140 76" className={styles.nubeTormenta}>
    <g style={{ animationDelay: `${retraso}s` }}>
      {/* Capa de atrás, más oscura, y capa de delante con luz arriba */}
      <path d="M22 60 C8 60 6 44 18 40 C18 26 34 20 44 28 C52 12 76 12 84 26 C96 16 118 22 118 38 C132 38 138 52 128 60Z" fill="#0e121b" />
      <path d="M14 70 C0 70 -2 52 12 48 C10 34 26 26 38 34 C44 18 66 14 78 28 C88 16 112 20 114 38 C130 36 140 52 132 64 C128 70 122 70 116 70Z" fill={`url(#${uid}nube)`} />
      <path d="M26 70 C38 64 54 66 62 70 M74 70 C86 64 102 65 112 70" fill="none" stroke="#0a0d14" strokeWidth={3} strokeLinecap="round" />
    </g>
  </Adorno>
)
/** Rayo ramificado que cae de la nube; aparece en el mismo instante en que se ilumina */
const RayoRamificado: React.FC<{ style: Pos; retraso: number }> = ({ style, retraso }) => (
  <Adorno style={style} viewBox="0 0 40 110" className={styles.relampago}>
    <g style={{ animationDelay: `${retraso}s` }} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 0 L14 30 L24 34 L10 70 L20 74 L12 108" stroke="#bff3ff" strokeWidth={6} opacity={0.45} />
      <path d="M22 0 L14 30 L24 34 L10 70 L20 74 L12 108" stroke="#ffffff" strokeWidth={2.4} />
      <path d="M24 34 L34 50 L30 62" stroke="#ffffff" strokeWidth={1.4} />
      <path d="M10 70 L2 84" stroke="#ffffff" strokeWidth={1.2} />
    </g>
  </Adorno>
)
/** Gotas de lluvia en diagonal bajo las nubes */
const Lluvia: React.FC<{ style: Pos }> = ({ style }) => (
  <Adorno style={style} viewBox="0 0 80 40" className={styles.lluvia}>
    {[[6, 0], [22, 6], [38, 2], [54, 8], [70, 1], [14, 18], [46, 20], [62, 16]].map(([x, y], i) => (
      <line key={i} x1={x} y1={y} x2={x - 4} y2={y + 12} stroke="#9fc7ff" strokeWidth={1.4} strokeLinecap="round" style={{ animationDelay: `${i * -0.17}s` }} />
    ))}
  </Adorno>
)
const Tormenta: React.FC<PropsAdornos> = ({ uid, discreto }) => (
  <>
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}nube`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4358" />
          <stop offset="0.55" stopColor="#212736" />
          <stop offset="1" stopColor="#141924" />
        </linearGradient>
      </defs>
    </svg>
    <RayoRamificado style={{ top: '0.6em', right: '3.6em', width: '2em', height: '5.4em' }} retraso={0} />
    <NubeTormenta uid={uid} style={{ top: '-3em', right: '-1.6em', width: '9.5em', height: '5.2em' }} retraso={0} />
    <RayoRamificado style={{ top: '0.4em', left: '2.8em', width: '1.4em', height: '3.8em' }} retraso={-2.3} />
    <NubeTormenta uid={uid} style={{ top: '-2.4em', left: '-1.3em', width: '7em', height: '3.8em', transform: 'scaleX(-1)' }} retraso={-2.3} />
    {!discreto && <>
      <Lluvia style={{ top: '0.4em', right: '0.6em', width: '5em', height: '2.5em' }} />
      <Lluvia style={{ top: '0.4em', left: '0.4em', width: '3.6em', height: '1.8em' }} />
      <Adorno style={{ bottom: '-0.8em', left: '30%', width: '40%', height: '1.6em' }} viewBox="0 0 200 20" className={styles.chispa}>
        <polyline points="0,10 14,6 26,13 40,4 54,12 70,7 84,14 100,5 116,12 130,6 146,13 162,5 178,11 200,9" fill="none" stroke="#bff3ff" strokeWidth={1.6} strokeLinejoin="round" />
      </Adorno>
    </>}
  </>
)

const ADORNOS: Record<IdMarcoPerfil, React.FC<PropsAdornos>> = {
  dorado: Dorado,
  estrellas: Destellos,
  sakura: Sakura,
  neko: Neko,
  llamas: Llamas,
  oni: Oni,
  olas: Olas,
  rayo: Tormenta,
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
