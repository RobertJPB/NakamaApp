import React, { useState } from 'react'
import styles from './DondeVerPanel.module.css'

interface StreamingPlatform {
  nombre: string
  url: string
  tipo: 'sub' | 'dub' | 'gratis' | 'premium'
  logo?: string
}

// Mapa de plataformas con íconos SVG inline y colores
const PLATFORM_CONFIG: Record<string, { color: string; bg: string; icon: string }> = {
  crunchyroll: {
    color: '#fff',
    bg: '#f47521',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.31 0 2.54.34 3.61.94L5.94 15.61A6.944 6.944 0 0 1 5 12c0-3.87 3.13-7 7-7zm0 14c-1.31 0-2.54-.34-3.61-.94l9.67-9.67c.6 1.07.94 2.3.94 3.61 0 3.87-3.13 7-7 7z"/></svg>`,
  },
  netflix: {
    color: '#fff',
    bg: '#e50914',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h2.5l9 14.5V3H19v18h-2.5L7.5 6.5V21H5z"/></svg>`,
  },
  funimation: {
    color: '#fff',
    bg: '#410099',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>`,
  },
  hidive: {
    color: '#fff',
    bg: '#00aeef',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>`,
  },
  amazon: {
    color: '#fff',
    bg: '#00a8e1',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/></svg>`,
  },
  vrv: {
    color: '#1a1a1a',
    bg: '#ffde00',
    icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L2 19h20L12 2z"/></svg>`,
  },
  default: {
    color: '#fff',
    bg: '#2c3440',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
  },
}

const TIPO_LABELS: Record<string, { label: string; color: string }> = {
  sub: { label: 'SUB', color: '#ffc107' },
  dub: { label: 'DUB', color: '#4fc3f7' },
  gratis: { label: 'GRATIS', color: '#43b581' },
  premium: { label: 'PREMIUM', color: '#9c88ff' },
}

function getPlatformConfig(nombre: string) {
  const key = nombre.toLowerCase().replace(/\s+/g, '')
  return PLATFORM_CONFIG[key] || PLATFORM_CONFIG.default
}

// Links por defecto populares (se usan cuando el backend no tiene datos)
function getDefaultLinksForAnime(titulo: string): StreamingPlatform[] {
  const q = encodeURIComponent(titulo)
  return [
    {
      nombre: 'Crunchyroll',
      url: `https://www.crunchyroll.com/search?q=${q}`,
      tipo: 'sub',
    },
    {
      nombre: 'Netflix',
      url: `https://www.netflix.com/search?q=${q}`,
      tipo: 'premium',
    },
    {
      nombre: 'Amazon',
      url: `https://www.primevideo.com/search/ref=atv_nb_sug_br_ss_4?phrase=${q}`,
      tipo: 'premium',
    },
  ]
}

interface DondeVerPanelProps {
  streamingLinks?: StreamingPlatform[] | null
  tituloAnime: string
}

export const DondeVerPanel: React.FC<DondeVerPanelProps> = ({
  streamingLinks,
  tituloAnime,
}) => {
  const [abierto, setAbierto] = useState(false)

  // Usar links del backend o fallback con búsquedas
  const platforms: StreamingPlatform[] =
    streamingLinks && streamingLinks.length > 0
      ? streamingLinks
      : getDefaultLinksForAnime(tituloAnime)

  return (
    <div className={styles.wrapper}>
      <button
        className={`${styles.trigger} ${abierto ? styles.triggerActivo : ''}`}
        onClick={() => setAbierto(v => !v)}
        aria-expanded={abierto}
        aria-label="Dónde ver este anime"
      >
        <span className={styles.triggerIcon}>▶</span>
        <span className={styles.triggerText}>Dónde Ver</span>
        <span className={`${styles.triggerChevron} ${abierto ? styles.chevronRotate : ''}`}>
          ›
        </span>
      </button>

      <div className={`${styles.panel} ${abierto ? styles.panelAbierto : ''}`}>
        <div className={styles.panelInner}>
          <p className={styles.panelHint}>Elige dónde reproducir este anime</p>
          <div className={styles.platformGrid}>
            {platforms.map((p, i) => {
              const cfg = getPlatformConfig(p.nombre)
              const tipo = TIPO_LABELS[p.tipo] || TIPO_LABELS.sub
              return (
                <a
                  key={i}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.platformCard}
                  style={{ '--plat-bg': cfg.bg, '--plat-color': cfg.color } as React.CSSProperties}
                >
                  <span
                    className={styles.platformIcon}
                    dangerouslySetInnerHTML={{ __html: cfg.icon }}
                  />
                  <span className={styles.platformName}>{p.nombre}</span>
                  <span
                    className={styles.platformTipo}
                    style={{ color: tipo.color }}
                  >
                    {tipo.label}
                  </span>
                </a>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
