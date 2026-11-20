import React, { useId } from 'react'
import type { IdMarcoPerfil } from '@nakama/shared'
import { Flor, PETALO } from './FondosAnimados'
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
const Destellos: React.FC<PropsAdornos> = ({ discreto }) => {
  const grupos: [Pos, number][] = [
    [{ top: '-1.1em', left: '-1.1em' }, 0],
    [{ top: '-1.1em', right: '-1.1em' }, 1],
    ...(discreto ? [] : [
      [{ bottom: '-1.1em', left: '-1.1em' }, 2],
      [{ bottom: '-1.1em', right: '-1.1em' }, 3],
    ] as [Pos, number][]),
  ]
  return (
    <>
      {grupos.map(([pos, i]) => (
        <Adorno key={i} style={{ ...pos, width: '4.2em', height: '4.2em' }} viewBox="-30 -30 60 60">
          <path d={DESTELLO} transform="scale(1.9)" fill="#fff" className={styles.titila} style={{ animationDelay: `${i * 0.7}s` }} />
          <path d={DESTELLO} transform={`translate(${i % 2 ? -17 : 17} ${i < 2 ? 15 : -15}) scale(0.8)`} fill="#d8c8ff" className={styles.titila} style={{ animationDelay: `${i * 0.7 + 0.9}s` }} />
          <path d={DESTELLO} transform={`translate(${i % 2 ? 6 : -6} ${i < 2 ? 22 : -22}) scale(0.5)`} fill="#ffe9a8" className={styles.titila} style={{ animationDelay: `${i * 0.7 + 1.6}s` }} />
        </Adorno>
      ))}
      {!discreto && [['18%', '-0.6em'], ['64%', '-0.5em']].map(([left, top], i) => (
        <Adorno key={`m${i}`} style={{ left, top, width: '1.4em', height: '1.4em' }} viewBox="-12 -12 24 24">
          <path d={DESTELLO} fill="#fff" className={styles.titila} style={{ animationDelay: `${1 + i}s` }} />
        </Adorno>
      ))}
    </>
  )
}

/* ── Dorado ─────────────────────────────────────────────────────── */
const EsquinaDorada: React.FC<{ uid: string; style: Pos; giro: string }> = ({ uid, style, giro }) => (
  <Adorno style={{ ...style, width: '5em', height: '5em', transform: giro }} viewBox="-6 -6 66 66">
    <g fill="none" stroke={`url(#${uid}oro)`} strokeLinecap="round">
      <path d="M4 56 L4 14 Q4 4 14 4 L56 4" strokeWidth={3} />
      <path d="M10 46 L10 18 Q10 10 18 10 L46 10" strokeWidth={1.2} />
      <path d="M14 4 C14 18 18 22 26 22 C31 22 33 17 30 14.5 C27.5 12.5 24 14.5 25.5 17.5" strokeWidth={1.8} />
      <path d="M4 14 C18 14 22 18 22 26 C22 31 17 33 14.5 30 C12.5 27.5 14.5 24 17.5 25.5" strokeWidth={1.8} />
    </g>
    <path d="M4 -3 L11 4 L4 11 L-3 4Z" fill={`url(#${uid}oro)`} stroke="#6b4a10" strokeWidth={0.8} />
    <circle cx={4} cy={4} r={1.8} fill="#fff6d1" />
  </Adorno>
)
const Dorado: React.FC<PropsAdornos> = ({ uid, discreto }) => (
  <>
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <linearGradient id={`${uid}oro`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2b0" />
          <stop offset="0.45" stopColor="#e3b048" />
          <stop offset="1" stopColor="#9a6a12" />
        </linearGradient>
      </defs>
    </svg>
    <EsquinaDorada uid={uid} style={{ top: '-0.7em', left: '-0.7em' }} giro="none" />
    <EsquinaDorada uid={uid} style={{ top: '-0.7em', right: '-0.7em' }} giro="scaleX(-1)" />
    {!discreto && <>
      <EsquinaDorada uid={uid} style={{ bottom: '-0.7em', left: '-0.7em' }} giro="scaleY(-1)" />
      <EsquinaDorada uid={uid} style={{ bottom: '-0.7em', right: '-0.7em' }} giro="scale(-1)" />
    </>}
    <Adorno style={{ top: '-0.95em', left: 'calc(50% - 1.6em)', width: '3.2em', height: '1.9em' }} viewBox="0 0 64 38">
      <path d="M32 2 L40 19 L32 36 L24 19Z" fill={`url(#${uid}oro)`} stroke="#6b4a10" strokeWidth={1} />
      <path d="M22 19 C14 19 10 12 4 14 M42 19 C50 19 54 12 60 14" fill="none" stroke={`url(#${uid}oro)`} strokeWidth={2} strokeLinecap="round" />
      <circle cx={32} cy={19} r={3.5} fill="#b3122e" stroke="#fff2b0" strokeWidth={1} />
    </Adorno>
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

/* ── Amatista ───────────────────────────────────────────────────── */
const cristal = (x: number, base: number, alto: number, ancho: number, giro: number, k: number) => {
  const punta = base - alto
  const hombro = punta + ancho * 1.3
  return (
    <g key={k} transform={`rotate(${giro} ${x} ${base})`}>
      <path d={`M${x - ancho} ${base} L${x - ancho} ${hombro} L${x} ${punta} L${x} ${base}Z`} fill="#c79bff" />
      <path d={`M${x} ${base} L${x} ${punta} L${x + ancho} ${hombro} L${x + ancho} ${base}Z`} fill="#7b3fd6" />
      <path d={`M${x - ancho * 0.55} ${base - 4} L${x - ancho * 0.55} ${hombro + 4}`} stroke="#f0e2ff" strokeWidth={1.2} opacity={0.8} />
      <path d={`M${x - ancho} ${hombro} L${x} ${punta} L${x + ancho} ${hombro}`} fill="none" stroke="#efe0ff" strokeWidth={0.8} />
    </g>
  )
}
const Racimo: React.FC<{ style: Pos; semilla: number }> = ({ style, semilla }) => {
  const piezas: [number, number, number, number][] = semilla === 1
    ? [[30, 44, 6, -32], [46, 62, 8, -14], [64, 80, 10, 0], [82, 58, 8, 16], [98, 40, 6, 34], [56, 34, 5, -40], [74, 36, 5, 40]]
    : [[30, 40, 6, -26], [48, 58, 8, -6], [66, 40, 6, 22]]
  return (
    <Adorno style={style} viewBox="0 0 128 90" className={styles.brillaCristal}>
      <ellipse cx={64} cy={86} rx={52} ry={6} fill="#3a1a66" />
      {piezas.map(([x, alto, ancho, giro], i) => cristal(x, 88, alto, ancho, giro, i))}
      <path d={DESTELLO} transform="translate(104 18) scale(0.6)" fill="#fff" className={styles.titila} />
      <path d={DESTELLO} transform="translate(20 30) scale(0.4)" fill="#fff" className={styles.titila} style={{ animationDelay: '1.2s' }} />
    </Adorno>
  )
}
const Cristales: React.FC<PropsAdornos> = ({ discreto }) => (
  <>
    <Racimo semilla={1} style={{ top: '-4.2em', left: 'calc(50% - 4.4em)', width: '8.8em', height: '6.2em' }} />
    {!discreto && <>
    <Racimo semilla={2} style={{ top: '-2.6em', left: '-1em', width: '5em', height: '3.5em', transform: 'rotate(-18deg)' }} />
    <Racimo semilla={2} style={{ top: '-2.6em', right: '-1em', width: '5em', height: '3.5em', transform: 'rotate(18deg) scaleX(-1)' }} />
    <Racimo semilla={2} style={{ bottom: '-1.4em', left: '-1.2em', width: '4.4em', height: '3em', transform: 'rotate(200deg)' }} />
    </>}
  </>
)

/* ── Fuego espiritual ───────────────────────────────────────────── */
const LLAMA = 'M15 60 C2 50 3 34 10 25 C10 33 14 35 15 29 C16 19 12 11 18 0 C21 13 30 22 28 40 C27 51 22 58 15 60Z'
const Llama: React.FC<{ style: Pos; retraso: number }> = ({ style, retraso }) => (
  <Adorno style={style} viewBox="0 0 30 60" className={styles.llama}>
    <g style={{ animationDelay: `${retraso}s` }}>
      <path d={LLAMA} fill="#5b3cff" opacity={0.9} />
      <path d={LLAMA} fill="#3fd0ff" transform="translate(4.5 16) scale(0.7)" />
      <path d={LLAMA} fill="#e9fbff" transform="translate(9 33) scale(0.4)" />
    </g>
  </Adorno>
)
const Llamas: React.FC<PropsAdornos> = ({ discreto }) => (
  <>
    {!discreto && [8, 24, 42, 60, 78].map((top, i) => (
      <React.Fragment key={i}>
        <Llama style={{ top: `${top}%`, left: '-1.1em', width: '1.6em', height: '3.2em' }} retraso={i * -0.37} />
        <Llama style={{ top: `${top + 6}%`, right: '-1.1em', width: '1.6em', height: '3.2em' }} retraso={i * -0.29 - 0.2} />
      </React.Fragment>
    ))}
    {[2, 12, 22, 33, 45, 57, 68, 79, 90].map((left, i) => (
      <Llama key={`t${i}`} style={{ left: `${left}%`, top: `${i % 2 ? -2.1 : -2.8}em`, width: `${i % 2 ? 1.5 : 2}em`, height: `${i % 2 ? 3 : 4}em` }} retraso={i * -0.23} />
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
const Shide: React.FC<{ left: string }> = ({ left }) => (
  <Adorno style={{ left, top: '0.2em', width: '0.9em', height: '2.4em' }} viewBox="0 0 12 34" className={styles.mece}>
    <path d="M2 0 L10 0 L10 8 L4 8 L4 16 L10 16 L10 24 L4 24 L4 34 L0 34 L0 20 L6 20 L6 12 L0 12 L0 4 L2 4Z" fill="#fbf7ee" stroke="#c9bfa8" strokeWidth={0.6} />
  </Adorno>
)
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
    <div className={styles.cuerda} />
    {['16%', '34%', '52%', '70%'].map((l) => <Shide key={l} left={l} />)}
    {!discreto && <Adorno style={{ right: '-1em', top: '38%', width: '2.2em', height: '5.4em', transform: 'rotate(8deg)' }} viewBox="0 0 30 74" className={styles.mece}>
      <rect x={2} y={2} width={26} height={70} rx={1.5} fill="#f6ecd2" stroke="#b9a676" strokeWidth={1} />
      <rect x={5} y={5} width={20} height={64} fill="none" stroke="#b3122e" strokeWidth={1.2} />
      <circle cx={15} cy={20} r={6.5} fill="none" stroke="#b3122e" strokeWidth={2} />
      <path d="M15 13.5 V26.5 M8.5 20 H21.5" stroke="#b3122e" strokeWidth={1.6} />
      <path d="M9 34 H21 M15 31 V60 M9 44 L21 40 M10 52 L20 50 M11 60 L19 64" stroke="#3a0408" strokeWidth={1.8} strokeLinecap="round" />
    </Adorno>}
  </>
)

/* ── Gran ola ───────────────────────────────────────────────────── */
const Ola: React.FC<{ style: Pos }> = ({ style }) => (
  <Adorno style={style} viewBox="0 0 160 100">
    <path d="M0 100 L0 58 C22 28 62 8 104 18 C134 26 146 50 128 64 C116 72 100 64 103 53 C105 45 116 46 117 52 C112 37 89 33 72 46 C52 62 52 86 72 100 Q36 92 0 100Z" fill="#1d4f8c" />
    <path d="M0 100 L0 72 C24 46 52 34 74 40 C58 50 50 70 60 100 Q30 93 0 100Z" fill="#163c6b" />
    <path d="M10 64 C34 34 66 22 98 26 M6 78 C28 54 50 44 68 46 M12 92 C26 72 40 62 56 60" stroke="#8fc3ec" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.85} />
    <g fill="#f7f3e6">
      {[[70, 14], [84, 13], [97, 15], [109, 19], [120, 25], [129, 33], [135, 43]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} q3 -7 7 -3 q-2 1 -2 4 q4 -3 6 1 q-6 2 -11 -2z`} />
      ))}
      <circle cx={140} cy={52} r={3} /><circle cx={133} cy={60} r={2.2} /><circle cx={124} cy={66} r={1.6} />
    </g>
    <g className={styles.espuma} fill="#f7f3e6">
      <circle cx={150} cy={30} r={2} /><circle cx={156} cy={42} r={1.5} /><circle cx={146} cy={18} r={1.3} />
    </g>
  </Adorno>
)
const Olas: React.FC<PropsAdornos> = ({ discreto }) => (
  <>
    {/* En discreto el borde se pierde hacia abajo: la ola rompe sobre el borde de arriba */}
    <Ola style={discreto
      ? { top: '-2.9em', left: '-1.2em', width: '5.4em', height: '3.4em' }
      : { bottom: '-0.35em', left: '-1.5em', width: '7.2em', height: '4.5em' }} />
    {!discreto && <Ola style={{ bottom: '-0.35em', right: '-1.5em', width: '5.6em', height: '3.5em', transform: 'scaleX(-1)' }} />}
    <Adorno style={{ top: '-1.3em', right: '1.4em', width: '2.8em', height: '2.8em' }} viewBox="0 0 40 40">
      <circle cx={20} cy={20} r={15} fill="#d9363e" stroke="#f7f3e6" strokeWidth={2.5} />
    </Adorno>
  </>
)

/* ── Tormenta ───────────────────────────────────────────────────── */
const RAYO = 'M18 0 L4 38 L14 38 L8 70 L28 26 L17 26 L24 0Z'
const Rayo: React.FC<{ style: Pos; retraso: number }> = ({ style, retraso }) => (
  <Adorno style={style} viewBox="0 0 32 72" className={styles.rayo}>
    <path d={RAYO} fill="#fff59a" stroke="#ffb300" strokeWidth={1.5} strokeLinejoin="round" style={{ animationDelay: `${retraso}s` }} />
  </Adorno>
)
const Tormenta: React.FC<PropsAdornos> = ({ discreto }) => (
  <>
    <Rayo style={{ top: '-2em', left: '-0.8em', width: '2em', height: '4.4em', transform: 'rotate(-20deg)' }} retraso={0} />
    <Rayo style={{ top: '-2.2em', right: '18%', width: '1.6em', height: '3.6em', transform: 'rotate(14deg)' }} retraso={0.9} />
    {!discreto && <>
    <Rayo style={{ bottom: '-1.8em', right: '-0.6em', width: '2em', height: '4.4em', transform: 'rotate(160deg)' }} retraso={1.7} />
    <Rayo style={{ bottom: '28%', left: '-1.2em', width: '1.4em', height: '3em', transform: 'rotate(-70deg)' }} retraso={2.4} />
    </>}
    <Adorno style={{ top: '-0.9em', left: '10%', width: '35%', height: '1.8em' }} viewBox="0 0 200 20" className={styles.chispa}>
      <polyline points="0,10 18,4 30,14 46,3 60,13 78,6 92,15 110,4 126,12 140,5 158,14 172,6 200,10" fill="none" stroke="#bff3ff" strokeWidth={2} strokeLinejoin="round" />
    </Adorno>
    {!discreto && (
    <Adorno style={{ bottom: '-0.9em', left: '45%', width: '30%', height: '1.8em' }} viewBox="0 0 200 20" className={styles.chispa}>
      <polyline points="0,10 20,15 34,5 50,14 66,4 82,12 98,6 116,15 132,5 150,13 168,4 200,10" fill="none" stroke="#fff59a" strokeWidth={2} strokeLinejoin="round" style={{ animationDelay: '1.1s' }} />
    </Adorno>
    )}
  </>
)

/* ── Neón ───────────────────────────────────────────────────────── */
const Neon: React.FC<PropsAdornos> = ({ discreto }) => (
  <>
    {[{ top: '-0.45em', left: '-0.45em' }, { top: '-0.45em', right: '-0.45em' }, { bottom: '-0.45em', left: '-0.45em' }, { bottom: '-0.45em', right: '-0.45em' }].slice(0, discreto ? 2 : 4).map((pos, i) => (
      <span key={i} className={styles.puntoNeon} style={{ ...pos, animationDelay: `${i * 0.5}s` }} />
    ))}
  </>
)

const ADORNOS: Record<IdMarcoPerfil, React.FC<PropsAdornos>> = {
  neon: Neon,
  dorado: Dorado,
  estrellas: Destellos,
  sakura: Sakura,
  neko: Neko,
  cristales: Cristales,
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
