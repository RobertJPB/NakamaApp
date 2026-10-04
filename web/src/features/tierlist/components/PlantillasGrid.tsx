import React from 'react'
import { MoreVertical, Trash2, Tv } from 'lucide-react'
import styles from '../pages/TierListPage.module.css'

interface Plantilla {
  id: string
  nombre: string
  usuarioId: string
  usuario: { username: string }
  datos: string | { filas?: { items?: { imagenUrl?: string }[] }[], pozo?: { imagenUrl?: string }[], coverImage?: string }
}

interface Props {
  plantillas: Plantilla[]
  usuario: { id: string } | null | undefined
  openDropdownId: string | null
  setOpenDropdownId: (id: string | null) => void
  handleEliminarPlantilla: (id: string, e: React.MouseEvent) => void
  cargarPlantilla: (datosStr: string | Record<string, unknown>) => void
}

export const PlantillasGrid: React.FC<Props> = ({
  plantillas,
  usuario,
  openDropdownId,
  setOpenDropdownId,
  handleEliminarPlantilla,
  cargarPlantilla
}) => {
  return (
    <div className={styles.plantillasSeccion}>
      <h2 className={styles.plantillasTitulo}>Plantillas de la Comunidad</h2>
      {plantillas.length === 0 ? (
        <p style={{ color: 'var(--color-texto-muted)', fontSize: 14 }}>Aún no hay plantillas guardadas.</p>
      ) : (
        <div className={styles.plantillasGrid}>
          {plantillas.map(p => {
            let imagenDestacada = null
            try {
              const d = typeof p.datos === 'string' ? JSON.parse(p.datos) : p.datos
              if (d.coverImage) {
                imagenDestacada = d.coverImage
              } else {
                const items = [...(d.pozo || []), ...(d.filas || d || []).flatMap((f: { items?: unknown[] }) => f.items || [])]
                imagenDestacada = items.find((i: { imagenUrl?: string } | undefined) => i && i.imagenUrl)?.imagenUrl || null
              }
            } catch {
              // ignore parse errors
            }

            return (
              <div 
                role="button" 
                tabIndex={0} 
                key={p.id} 
                className={styles.plantillaCard} 
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} 
                onClick={() => cargarPlantilla(p.datos)}
              >
                {usuario && usuario.id === p.usuarioId && (
                  <div className={styles.plantillaOptions}>
                    <button 
                      className={styles.btnOptions} 
                      onClick={(e) => { e.stopPropagation(); setOpenDropdownId(openDropdownId === p.id ? null : p.id) }}
                    >
                      <MoreVertical size={16} />
                    </button>
                    {openDropdownId === p.id && (
                      <div className={styles.dropdownMenu}>
                        <button className={`${styles.dropdownItem} ${styles.dropdownItemDanger}`} onClick={(e) => handleEliminarPlantilla(p.id, e)}>
                          <Trash2 size={14} /> Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                )}
                <div className={styles.plantillaPortada}>
                  {imagenDestacada ? (
                    <img 
                      src={imagenDestacada.startsWith('data:') ? imagenDestacada : `/api/animes/proxy-image?url=${encodeURIComponent(imagenDestacada)}`} 
                      alt={p.nombre} 
                      loading="lazy" 
                      crossOrigin="anonymous" 
                    />
                  ) : (
                    <div className={styles.plantillaFallback}><Tv size={32} /></div>
                  )}
                </div>
                <div className={styles.plantillaInfo}>
                  <h4 className={styles.plantillaName}>{p.nombre}</h4>
                  <span className={styles.plantillaAuthor}>Por @{p.usuario.username}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
