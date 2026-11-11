import React from 'react'
import { getPixelSvgForLogro, sanitizeLogroSvg } from '../../../lib/achievements'
import { useLogrosPerfil } from '../queries'
import styles from '../pages/PerfilPage.module.css'

interface Props {
  perfilId: string
  esMiPerfil: boolean
  onEquiparLogro: (logroId: string) => void
  logroDestacadoId: string | null
}

interface LogroPerfil {
  id: string
  nombre: string
  descripcion: string
  condicion: string
  desbloqueado: boolean
}

// Los números van en la fuente pixel para reforzar el estilo retro
const conNumerosPixel = (texto: string) =>
  (texto || '').split(/(\d+)/g).map((parte, i) =>
    /\d+/.test(parte) ? <span key={i} className={styles.logroNumber}>{parte}</span> : parte
  )

export const PerfilTabMedallas: React.FC<Props> = ({ perfilId, esMiPerfil, onEquiparLogro, logroDestacadoId }) => {
  const { data: logros = [], isLoading } = useLogrosPerfil(perfilId) as { data?: LogroPerfil[]; isLoading: boolean }

  if (isLoading) {
    return (
      <div style={{ width: '100%' }}>
        <div className={styles.logroGrid}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className={styles.logroCardSkeleton} />
          ))}
        </div>
      </div>
    )
  }

  const desbloqueados = logros.filter((l) => l.desbloqueado).length
  const porcentaje = logros.length > 0 ? Math.round((desbloqueados / logros.length) * 100) : 0

  return (
    <div style={{ width: '100%' }}>
      <div className={styles.logroHeader}>
        <span className={styles.logroContador}>
          <span className={styles.logroContadorNum}>{desbloqueados}</span>
          &nbsp;/&nbsp;{logros.length} logros desbloqueados
        </span>
        <div className={styles.logroBarraWrap}>
          <div className={styles.logroBarra} style={{ width: `${porcentaje}%` }} />
        </div>
      </div>

      <div className={styles.logroGrid}>
        {logros.map((logro) => {
          const desbloqueado = logro.desbloqueado
          const equipado = logroDestacadoId === logro.id
          return (
            <div
              key={logro.id}
              title={desbloqueado ? `${logro.nombre}: ${logro.descripcion}` : '???'}
              className={`${styles.logroCard} ${desbloqueado ? styles.logroCardDesbloqueado : styles.logroCardBloqueado}`}
            >
              <div className={`${styles.logroIconoWrap} ${desbloqueado ? styles.logroIconoDesbloqueado : styles.logroIconoBloqueado}`}>
                {desbloqueado ? (
                  <span
                    className={styles.logroSvg}
                    dangerouslySetInnerHTML={{ __html: sanitizeLogroSvg(getPixelSvgForLogro(logro)) }}
                  />
                ) : (
                  <span className={styles.logroInterrogacion}>?</span>
                )}
              </div>

              <div className={styles.logroTextoWrap}>
                <div className={`${styles.logroTitulo} ${desbloqueado ? styles.logroTituloDesbloqueado : styles.logroTituloBloqueado}`}>
                  {desbloqueado ? conNumerosPixel(logro.nombre) : '???'}
                </div>
                <div className={styles.logroDesc}>
                  {desbloqueado ? conNumerosPixel(logro.descripcion) : 'Logro bloqueado'}
                </div>

                {esMiPerfil && desbloqueado && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onEquiparLogro(logro.id) }}
                    style={{
                      marginTop: '8px',
                      padding: '4px 8px',
                      fontSize: '10px',
                      background: equipado ? 'var(--color-primario)' : 'rgba(255,255,255,0.1)',
                      color: equipado ? '#000' : '#fff',
                      border: 'none',
                      borderRadius: 0,
                      cursor: 'pointer',
                      fontFamily: "'Pixelify Sans', monospace",
                      fontWeight: 500,
                      alignSelf: 'flex-start',
                    }}
                  >
                    {equipado ? '★ Equipado' : 'Equipar'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
