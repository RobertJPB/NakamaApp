import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, Play } from 'lucide-react'
import styles from './DondeVerPanel.module.css'

interface StreamingPlatform {
  nombre: string
  url: string
  tipo: 'sub' | 'dub' | 'gratis' | 'premium'
}

// Mapa de plataformas con dominios para obtener favicons de alta resolución
const PLATFORM_CONFIG: Record<string, { color: string; bg: string; domain: string }> = {
  crunchyroll: {
    color: '#fff',
    bg: '#f47521',
    domain: 'crunchyroll.com',
  },
  netflix: {
    color: '#fff',
    bg: '#e50914',
    domain: 'netflix.com',
  },
  funimation: {
    color: '#fff',
    bg: '#410099',
    domain: 'funimation.com',
  },
  hidive: {
    color: '#fff',
    bg: '#00aeef',
    domain: 'hidive.com',
  },
  amazon: {
    color: '#fff',
    bg: '#00a8e1',
    domain: 'primevideo.com',
  },
  vrv: {
    color: '#1a1a1a',
    bg: '#ffde00',
    domain: 'vrv.co',
  },
  default: {
    color: '#fff',
    bg: '#2c3440',
    domain: 'google.com',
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

// Links por defecto populares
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

  // Bloquear scroll al abrir el modal
  useEffect(() => {
    if (abierto) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => { document.body.style.overflow = 'unset' }
  }, [abierto])

  const platforms: StreamingPlatform[] =
    streamingLinks && streamingLinks.length > 0
      ? streamingLinks
      : getDefaultLinksForAnime(tituloAnime)

  return (
    <>
      <button
        className={styles.triggerBtn}
        onClick={() => setAbierto(true)}
      >
        <Play size={16} fill="currentColor" />
        <span>Dónde Ver</span>
      </button>

      {abierto && createPortal(
        <div className={styles.modalOverlay} onClick={() => setAbierto(false)}>
          <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h4 className={styles.modalTitle}>Dónde ver {tituloAnime}</h4>
              <button className={styles.closeBtn} onClick={() => setAbierto(false)}>
                <X size={20} />
              </button>
            </div>
            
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
                    <img 
                      src={`https://www.google.com/s2/favicons?domain=${cfg.domain}&sz=64`} 
                      alt={p.nombre} 
                      className={styles.platformIconImg} 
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
            
            <p className={styles.modalFooterText}>
              Selecciona una plataforma para ir directamente. Requiere suscripción según el proveedor.
            </p>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
