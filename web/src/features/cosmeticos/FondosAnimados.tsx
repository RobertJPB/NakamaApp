import React, { useId } from 'react'
import type { IdFondoPerfil } from '@nakama/shared'
import styles from './cosmeticos.module.css'

/**
 * Escenas de los fondos del perfil. Todas son SVG dibujados aquí (sin imágenes externas)
 * con un viewBox ancho que se recorta al tamaño de la cabecera.
 */

const W = 1200
const H = 320

/** Números pseudoaleatorios con semilla: las estrellas y ventanas salen siempre igual */
export const aleatorio = (semilla: number) => () => {
  semilla |= 0
  semilla = (semilla + 0x6d2b79f5) | 0
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const estrellas = (n: number, semilla: number, altoMax = H) => {
  const r = aleatorio(semilla)
  return Array.from({ length: n }, () => ({
    x: r() * W,
    y: r() * altoMax,
    tam: 0.6 + r() * 1.6,
    retraso: r() * 4,
    duracion: 2 + r() * 3,
  }))
}

/** Pétalo de cerezo con la muesca en la punta, centrado en (0,0) */
export const PETALO = 'M0 0 C-5 -4 -6 -11 -2.5 -15 L0 -12.5 L2.5 -15 C6 -11 5 -4 0 0Z'

export const Flor: React.FC<{ x: number; y: number; r?: number; giro?: number; color?: string; centro?: string }> = ({
  x, y, r = 1, giro = 0, color = '#ffc6dd', centro = '#e2557f',
}) => (
  <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${r})`}>
    {[0, 72, 144, 216, 288].map((a) => (
      <path key={a} d={PETALO} fill={color} stroke="#f49bbd" strokeWidth={0.6} transform={`rotate(${a})`} />
    ))}
    <circle r={3} fill={centro} />
    {[0, 72, 144, 216, 288].map((a) => (
      <circle key={`e${a}`} r={0.9} cx={0} cy={-5.5} fill="#fff3a8" transform={`rotate(${a + 36})`} />
    ))}
  </g>
)

const Atardecer: React.FC<{ uid: string }> = ({ uid }) => (
  <>
    <defs>
      <linearGradient id={`${uid}cielo`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1c0b3a" />
        <stop offset="0.45" stopColor="#7b1f5c" />
        <stop offset="0.75" stopColor="#e2543e" />
        <stop offset="1" stopColor="#ffb85c" />
      </linearGradient>
      <linearGradient id={`${uid}sol`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff1a8" />
        <stop offset="1" stopColor="#ff6b4a" />
      </linearGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${uid}cielo)`} />
    <circle cx={W / 2} cy={235} r={120} fill="#ffcf7a" opacity={0.18} />
    <g className={styles.flotaLento}>
      <circle cx={W / 2} cy={235} r={92} fill={`url(#${uid}sol)`} />
      {/* Franjas recortadas del sol, estilo retro */}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={W / 2 - 100} y={205 + i * 16} width={200} height={3 + i * 1.6} fill="#c43c4f" opacity={0.9} />
      ))}
    </g>
    <path d="M0 250 L120 190 L210 230 L330 150 L450 235 L560 200 L640 245 L760 170 L880 230 L980 185 L1100 240 L1200 205 L1200 320 L0 320Z" fill="#5a1747" opacity={0.85} />
    <path d="M0 280 L90 245 L200 275 L300 230 L420 285 L540 250 L660 290 L780 240 L900 280 L1030 245 L1200 285 L1200 320 L0 320Z" fill="#2e0d33" />
    <g fill="none" stroke="#2e0d33" strokeWidth={2.2} strokeLinecap="round" className={styles.pajaros}>
      <path d="M300 95 q8 -8 16 0 q8 -8 16 0" />
      <path d="M345 75 q6 -6 12 0 q6 -6 12 0" />
      <path d="M820 110 q7 -7 14 0 q7 -7 14 0" />
    </g>
  </>
)

const Seigaiha: React.FC<{ uid: string }> = ({ uid }) => (
  <>
    <defs>
      <pattern id={`${uid}olas`} width={60} height={30} patternUnits="userSpaceOnUse">
        {/* Escamas de radio 30 en filas desplazadas: las de abajo tapan la parte baja de las de arriba */}
        {[[30, 0], [0, 15], [60, 15], [30, 30]].map(([cx, cy]) => (
          <g key={`${cx}-${cy}`}>
            {[30, 23, 16, 9].map((r, i) => (
              <circle key={r} cx={cx} cy={cy} r={r} fill={i % 2 ? '#123a5a' : '#1a5a7a'} stroke="#7fd3e0" strokeWidth={1.2} />
            ))}
          </g>
        ))}
      </pattern>
      <linearGradient id={`${uid}velo`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#0a1a2e" stopOpacity={0.15} />
        <stop offset="1" stopColor="#0a1a2e" stopOpacity={0.75} />
      </linearGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${uid}olas)`} />
    <rect width={W} height={H} fill={`url(#${uid}velo)`} />
  </>
)

const Noche: React.FC<{ uid: string }> = ({ uid }) => (
  <>
    <defs>
      <linearGradient id={`${uid}cielo`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#050816" />
        <stop offset="0.7" stopColor="#13235a" />
        <stop offset="1" stopColor="#2f3f8f" />
      </linearGradient>
      <radialGradient id={`${uid}via`} cx="0.6" cy="0.3" r="0.6">
        <stop offset="0" stopColor="#8a7dff" stopOpacity={0.35} />
        <stop offset="1" stopColor="#8a7dff" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={`${uid}halo`}>
        <stop offset="0.45" stopColor="#fdf6d8" stopOpacity={0.22} />
        <stop offset="1" stopColor="#fdf6d8" stopOpacity={0} />
      </radialGradient>
      <mask id={`${uid}creciente`}>
        <circle cx={1040} cy={90} r={34} fill="#fff" />
        <circle cx={1054} cy={80} r={30} fill="#000" />
      </mask>
      <linearGradient id={`${uid}fugaz`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity={0} />
        <stop offset="1" stopColor="#fff" />
      </linearGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${uid}cielo)`} />
    <ellipse cx={720} cy={110} rx={520} ry={90} fill={`url(#${uid}via)`} transform="rotate(-12 720 110)" />
    {estrellas(110, 7, 250).map((e, i) => (
      <circle
        key={i} cx={e.x} cy={e.y} r={e.tam} fill="#fff"
        className={styles.titila}
        style={{ animationDelay: `${e.retraso}s`, animationDuration: `${e.duracion}s` }}
      />
    ))}
    {/* Estrellas grandes en cruz */}
    {[[180, 70], [930, 50], [610, 140]].map(([x, y], i) => (
      <path key={i} d={`M${x} ${y - 9} L${x + 1.6} ${y - 1.6} L${x + 9} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 9} L${x - 1.6} ${y + 1.6} L${x - 9} ${y} L${x - 1.6} ${y - 1.6}Z`}
        fill="#fff" className={styles.titila} style={{ animationDelay: `${i * 1.3}s` }} />
    ))}
    <g className={styles.fugaz}>
      <line x1={0} y1={0} x2={140} y2={0} stroke={`url(#${uid}fugaz)`} strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={140} cy={0} r={2.5} fill="#fff" />
    </g>
    <circle cx={1040} cy={90} r={70} fill={`url(#${uid}halo)`} />
    <circle cx={1040} cy={90} r={34} fill="#fdf6d8" mask={`url(#${uid}creciente)`} />
    <path d="M0 270 C150 230 260 260 380 245 C520 228 600 275 760 255 C900 238 1030 262 1200 240 L1200 320 L0 320Z" fill="#0b1029" />
    <path d="M0 295 C180 275 330 300 520 285 C700 272 880 300 1200 280 L1200 320 L0 320Z" fill="#060918" />
  </>
)

const Hanami: React.FC<{ uid: string }> = ({ uid }) => {
  const r = aleatorio(31)
  const caidos = Array.from({ length: 26 }, () => ({
    x: r() * W, retraso: -r() * 10, dur: 7 + r() * 6, tam: 0.6 + r() * 0.7, giro: r() * 360,
  }))
  const racimo = (cx: number, cy: number, n: number, sem: number) => {
    const rr = aleatorio(sem)
    return Array.from({ length: n }, (_, i) => (
      <Flor key={i} x={cx + (rr() - 0.5) * 120} y={cy + (rr() - 0.5) * 60} r={0.9 + rr() * 0.8} giro={rr() * 72}
        color={rr() > 0.5 ? '#ffd3e4' : '#ffb7d0'} />
    ))
  }
  return (
    <>
      <defs>
        <linearGradient id={`${uid}cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe3ec" />
          <stop offset="0.6" stopColor="#f8b4cb" />
          <stop offset="1" stopColor="#c86b98" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${uid}cielo)`} />
      <circle cx={860} cy={150} r={70} fill="#fff6f0" opacity={0.7} />
      <path d="M0 260 C200 225 360 250 520 238 C700 225 860 260 1200 230 L1200 320 L0 320Z" fill="#b25784" opacity={0.55} />
      <path d="M0 290 C240 270 420 295 640 282 C860 270 1000 292 1200 276 L1200 320 L0 320Z" fill="#8c3d68" opacity={0.7} />
      {/* Ramas */}
      <g stroke="#4a2533" strokeLinecap="round" fill="none">
        <path d="M-10 30 C80 50 160 40 250 85 C300 110 340 100 390 120" strokeWidth={11} />
        <path d="M150 48 C170 90 160 120 200 150" strokeWidth={6} />
        <path d="M260 88 C290 60 330 55 360 40" strokeWidth={5} />
        <path d="M1210 10 C1120 40 1060 30 990 70 C950 92 920 88 880 105" strokeWidth={11} />
        <path d="M1060 38 C1050 80 1065 110 1030 140" strokeWidth={6} />
      </g>
      {racimo(120, 50, 9, 3)}
      {racimo(300, 95, 10, 4)}
      {racimo(200, 150, 6, 5)}
      {racimo(1080, 45, 10, 6)}
      {racimo(930, 95, 8, 8)}
      {racimo(1030, 140, 5, 9)}
      {caidos.map((p, i) => (
        <g key={i} transform={`translate(${p.x} 0)`}>
          <path d={PETALO} fill="#ffc2d8" className={styles.petaloCae}
            style={{ animationDelay: `${p.retraso}s`, animationDuration: `${p.dur}s`, ['--giro' as string]: `${p.giro}deg`, ['--tam' as string]: p.tam }} />
        </g>
      ))}
    </>
  )
}

const CiudadNeon: React.FC<{ uid: string }> = ({ uid }) => {
  const r = aleatorio(99)
  const edificios: { x: number; w: number; h: number; capa: number }[] = []
  for (const capa of [0, 1]) {
    let x = -20
    while (x < W) {
      const w = 40 + r() * 70
      edificios.push({ x, w, h: (capa ? 45 : 70) + r() * (capa ? 80 : 90), capa })
      x += w + (capa ? 4 : 10)
    }
  }
  const suelo = 250
  return (
    <>
      <defs>
        <linearGradient id={`${uid}cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0221" />
          <stop offset="0.6" stopColor="#2a0a4a" />
          <stop offset="1" stopColor="#6b1a6e" />
        </linearGradient>
        <linearGradient id={`${uid}sol`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe066" />
          <stop offset="1" stopColor="#ff2e88" />
        </linearGradient>
        <linearGradient id={`${uid}suelo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b0738" />
          <stop offset="1" stopColor="#0d0221" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${uid}cielo)`} />
      <g className={styles.flotaLento}>
        <circle cx={W / 2} cy={150} r={115} fill={`url(#${uid}sol)`} opacity={0.95} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={W / 2 - 120} y={150 + i * 17} width={240} height={2.5 + i * 1.8} fill="#2a0a4a" />
        ))}
      </g>
      {edificios.filter((e) => e.capa === 0).map((e, i) => (
        <rect key={`a${i}`} x={e.x} y={suelo - e.h} width={e.w} height={e.h} fill="#1b0833" />
      ))}
      {edificios.filter((e) => e.capa === 1).map((e, i) => {
        const ventanas = []
        for (let vy = suelo - e.h + 10; vy < suelo - 8; vy += 12) {
          for (let vx = e.x + 6; vx < e.x + e.w - 8; vx += 10) {
            if (r() > 0.62) ventanas.push(
              <rect key={`${vx}-${vy}`} x={vx} y={vy} width={4} height={6}
                fill={r() > 0.5 ? '#ff4fd8' : '#38e8ff'}
                className={r() > 0.85 ? styles.parpadea : undefined}
                style={{ animationDelay: `${r() * 5}s` }} />
            )
          }
        }
        return (
          <g key={`b${i}`}>
            <rect x={e.x} y={suelo - e.h} width={e.w} height={e.h} fill="#0f0420" />
            <rect x={e.x} y={suelo - e.h} width={e.w} height={2} fill={i % 3 ? '#38e8ff' : '#ff4fd8'} opacity={0.8} />
            {ventanas}
          </g>
        )
      })}
      <rect y={suelo} width={W} height={H - suelo} fill={`url(#${uid}suelo)`} />
      {/* Rejilla en perspectiva */}
      <g stroke="#ff4fd8" strokeWidth={1.2} opacity={0.75}>
        {Array.from({ length: 25 }, (_, i) => {
          const x = (i - 12) * 100
          return <line key={`v${i}`} x1={W / 2 + x * 0.25} y1={suelo} x2={W / 2 + x * 1.6} y2={H} />
        })}
      </g>
      <g className={styles.rejilla} stroke="#ff4fd8" strokeWidth={1.2} opacity={0.75}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={0} x2={W} y1={suelo + Math.pow(i / 5, 1.8) * 70} y2={suelo + Math.pow(i / 5, 1.8) * 70} />
        ))}
      </g>
      <line x1={0} x2={W} y1={suelo} y2={suelo} stroke="#38e8ff" strokeWidth={2} />
    </>
  )
}

const Aurora: React.FC<{ uid: string }> = ({ uid }) => (
  <>
    <defs>
      <linearGradient id={`${uid}cielo`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#020b16" />
        <stop offset="1" stopColor="#0b2a3a" />
      </linearGradient>
      <linearGradient id={`${uid}banda1`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7cffcb" stopOpacity={0} />
        <stop offset="0.5" stopColor="#3dffa8" stopOpacity={0.75} />
        <stop offset="1" stopColor="#1bd1ff" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={`${uid}banda2`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c27dff" stopOpacity={0} />
        <stop offset="0.5" stopColor="#b35cff" stopOpacity={0.6} />
        <stop offset="1" stopColor="#3dffa8" stopOpacity={0} />
      </linearGradient>
      <filter id={`${uid}difumina`} x="-10%" y="-50%" width="120%" height="200%">
        <feGaussianBlur stdDeviation={14} />
      </filter>
    </defs>
    <rect width={W} height={H} fill={`url(#${uid}cielo)`} />
    {estrellas(70, 21, 220).map((e, i) => (
      <circle key={i} cx={e.x} cy={e.y} r={e.tam * 0.8} fill="#fff" opacity={0.8}
        className={styles.titila} style={{ animationDelay: `${e.retraso}s` }} />
    ))}
    <g filter={`url(#${uid}difumina)`}>
      <path className={styles.aurora1} d="M-200 120 C0 40 200 180 400 90 C600 0 800 160 1000 80 C1200 0 1300 120 1400 90 L1400 190 C1200 230 1100 140 900 190 C700 240 500 120 300 200 C100 270 0 170 -200 220Z" fill={`url(#${uid}banda1)`} />
      <path className={styles.aurora2} d="M-200 70 C50 130 250 20 500 80 C750 140 950 30 1400 70 L1400 140 C1100 110 900 200 600 150 C350 110 150 190 -200 150Z" fill={`url(#${uid}banda2)`} />
    </g>
    <path d="M0 250 L90 200 L150 230 L260 160 L340 220 L420 190 L520 245 L640 175 L720 215 L820 150 L930 230 L1010 200 L1100 235 L1200 190 L1200 320 L0 320Z" fill="#06141f" />
    <path d="M820 150 L850 172 L838 170 L828 180 L812 168 L800 174Z M260 160 L285 180 L270 178 L262 186 L250 176 L240 180Z" fill="#cfe9f2" opacity={0.75} />
    <path d="M0 285 C200 270 400 295 600 280 C800 268 1000 292 1200 278 L1200 320 L0 320Z" fill="#030b12" />
  </>
)

const LunaCarmesi: React.FC<{ uid: string }> = ({ uid }) => (
  <>
    <defs>
      <linearGradient id={`${uid}cielo`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#12030a" />
        <stop offset="0.65" stopColor="#4a0b1c" />
        <stop offset="1" stopColor="#8a1c22" />
      </linearGradient>
      <radialGradient id={`${uid}luna`} cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#ff8a6a" />
        <stop offset="0.6" stopColor="#e0333a" />
        <stop offset="1" stopColor="#9e1424" />
      </radialGradient>
      <radialGradient id={`${uid}halo`}>
        <stop offset="0.55" stopColor="#ff3b3b" stopOpacity={0.35} />
        <stop offset="1" stopColor="#ff3b3b" stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${uid}cielo)`} />
    <circle cx={380} cy={150} r={170} fill={`url(#${uid}halo)`} className={styles.late} />
    <circle cx={380} cy={150} r={95} fill={`url(#${uid}luna)`} />
    <g fill="#a3182a" opacity={0.55}>
      <circle cx={350} cy={120} r={14} /><circle cx={410} cy={175} r={20} /><circle cx={395} cy={110} r={7} /><circle cx={340} cy={180} r={9} />
    </g>
    <g fill="#2a0610" opacity={0.92}>
      <g className={styles.nubes}>
        <path d="M120 170 q30 -28 70 -10 q30 -30 75 -5 q40 -8 50 22 q-100 14 -195 -7z" />
        <path d="M520 120 q25 -24 60 -8 q30 -26 66 -4 q34 -6 44 18 q-90 12 -170 -6z" />
      </g>
    </g>
    {/* Torii */}
    <g fill="#14030a">
      <path d="M830 92 Q955 74 1080 92 L1084 108 Q955 92 826 108Z" />
      <rect x={850} y={120} width={210} height={12} />
      <rect x={872} y={100} width={16} height={190} />
      <rect x={1022} y={100} width={16} height={190} />
      <rect x={948} y={108} width={12} height={20} />
    </g>
    <g fill="none" stroke="#14030a" strokeWidth={2.4} strokeLinecap="round" className={styles.pajaros}>
      <path d="M560 70 q8 -8 16 0 q8 -8 16 0" />
      <path d="M610 52 q6 -6 12 0 q6 -6 12 0" />
      <path d="M650 82 q5 -5 10 0 q5 -5 10 0" />
    </g>
    <path d="M0 280 C180 262 360 290 560 276 C760 262 960 290 1200 270 L1200 320 L0 320Z" fill="#0c0206" />
  </>
)

const ESCENAS: Record<IdFondoPerfil, React.FC<{ uid: string }>> = {
  atardecer: Atardecer,
  seigaiha: Seigaiha,
  noche: Noche,
  hanami: Hanami,
  'neon-city': CiudadNeon,
  aurora: Aurora,
  'luna-carmesi': LunaCarmesi,
}

export const FondoAnimado: React.FC<{ id: string; quieto?: boolean }> = ({ id, quieto }) => {
  const uid = useId().replace(/:/g, '')
  const Escena = ESCENAS[id as IdFondoPerfil]
  if (!Escena) return null
  return (
    <svg
      className={`${styles.escena} ${quieto ? styles.quieto : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <Escena uid={uid} />
    </svg>
  )
}
