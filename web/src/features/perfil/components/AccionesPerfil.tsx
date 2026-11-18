import React, { useEffect, useRef, useState } from 'react'
import { Check, Flag, Link2, MoreHorizontal, UserPlus, Ban } from 'lucide-react'
import toast from 'react-hot-toast'
import { ReportarModal } from '../../../components/shared/ReportarModal'
import styles from './AccionesPerfil.module.css'

interface Props {
  usuarioId: string
  username: string
  esSeguido: boolean
  onSeguir: () => void
  siguiendoPendiente: boolean
  onBloquear: () => void
  bloqueoPendiente: boolean
}

/**
 * Acciones sobre el perfil de otra persona: Seguir / Siguiendo y un menú "⋯"
 * con copiar enlace, reportar y bloquear (las acciones poco frecuentes no van a la vista).
 */
export const AccionesPerfil: React.FC<Props> = ({
  usuarioId, username, esSeguido, onSeguir, siguiendoPendiente, onBloquear, bloqueoPendiente,
}) => {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [reportando, setReportando] = useState(false)
  const contenedor = useRef<HTMLDivElement>(null)
  const botonMenu = useRef<HTMLButtonElement>(null)

  // Cierra el menú al pulsar fuera o con Escape
  useEffect(() => {
    if (!menuAbierto) return
    const fuera = (e: MouseEvent) => {
      if (contenedor.current && !contenedor.current.contains(e.target as Node)) setMenuAbierto(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenuAbierto(false); botonMenu.current?.focus() }
    }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', escape)
    }
  }, [menuAbierto])

  const copiarEnlace = async () => {
    setMenuAbierto(false)
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/perfil/${username}`)
      toast.success('Enlace del perfil copiado')
    } catch {
      toast.error('No se pudo copiar el enlace')
    }
  }

  return (
    <div className={styles.acciones} ref={contenedor}>
      <button
        type="button"
        className={`${styles.btnSeguir} ${esSeguido ? styles.siguiendo : ''}`}
        onClick={onSeguir}
        disabled={siguiendoPendiente}
        aria-pressed={esSeguido}
        aria-label={esSeguido ? `Dejar de seguir a @${username}` : `Seguir a @${username}`}
      >
        {esSeguido ? (
          <>
            <span className={styles.textoNormal}><Check size={16} strokeWidth={2.5} /> Siguiendo</span>
            {/* Al pasar el ratón se ve qué pasará al pulsar */}
            <span className={styles.textoHover}>Dejar de seguir</span>
          </>
        ) : (
          <span className={styles.textoNormal}><UserPlus size={16} strokeWidth={2.5} /> Seguir</span>
        )}
      </button>

      <div className={styles.menuWrap}>
        <button
          ref={botonMenu}
          type="button"
          className={styles.btnMas}
          onClick={() => setMenuAbierto(a => !a)}
          aria-haspopup="menu"
          aria-expanded={menuAbierto}
          aria-label="Más opciones"
        >
          <MoreHorizontal size={20} />
        </button>

        {menuAbierto && (
          <div className={styles.menu} role="menu">
            <button type="button" role="menuitem" className={styles.opcion} onClick={copiarEnlace}>
              <Link2 size={16} /> Copiar enlace del perfil
            </button>
            <button
              type="button"
              role="menuitem"
              className={styles.opcion}
              onClick={() => { setMenuAbierto(false); setReportando(true) }}
            >
              <Flag size={16} /> Reportar a @{username}
            </button>
            <div className={styles.separador} role="separator" />
            <button
              type="button"
              role="menuitem"
              className={`${styles.opcion} ${styles.opcionPeligro}`}
              onClick={() => { setMenuAbierto(false); onBloquear() }}
              disabled={bloqueoPendiente}
            >
              <Ban size={16} /> Bloquear a @{username}
            </button>
          </div>
        )}
      </div>

      <ReportarModal
        isOpen={reportando}
        onClose={() => setReportando(false)}
        tipoContenido="USUARIO"
        reportadoId={usuarioId}
        contenidoId={usuarioId}
      />
    </div>
  )
}
