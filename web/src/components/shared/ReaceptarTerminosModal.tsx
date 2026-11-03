import React, { useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import { configuracionApi } from '../../features/configuracion/api'
import toast from 'react-hot-toast'

export const ReaceptarTerminosModal: React.FC = () => {
  const { usuario, setUsuario, signOut } = useAuthStore()
  const [aceptaTerminos, setAceptaTerminos] = useState(false)
  const [edadConfirmada, setEdadConfirmada] = useState(false)
  const [guardando, setGuardando] = useState(false)

  if (!usuario || !usuario.necesitaReaceptarTerminos) {
    return null
  }

  const handleAceptar = async () => {
    if (!aceptaTerminos || !edadConfirmada) {
      toast.error('Debes marcar ambas casillas para continuar')
      return
    }

    setGuardando(true)
    try {
      await configuracionApi.aceptarTerminos({
        edadConfirmada: true,
      })

      setUsuario({
        ...usuario,
        necesitaReaceptarTerminos: false,
      })

      toast.success('¡Términos actualizados exitosamente! Gracias.')
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Error al guardar la aceptación de términos'
      toast.error(errorMsg)
    } finally {
      setGuardando(false)
    }
  }

  const deshabilitado = !aceptaTerminos || !edadConfirmada || guardando
  const estiloCasilla: React.CSSProperties = {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    fontSize: '0.85rem',
    cursor: 'pointer',
    lineHeight: 1.45,
    color: '#d4d4d8',
  }
  const estiloEnlace: React.CSSProperties = { color: 'var(--color-acento, #e63946)', textDecoration: 'underline' }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '16px',
      }}
      data-testid="reaceptar-terminos-modal"
    >
      <div
        style={{
          position: 'relative',
          backgroundColor: '#0a0a0d',
          border: '1px solid #26262c',
          borderRadius: '4px',
          maxWidth: '460px',
          width: '100%',
          padding: '28px',
          color: '#f4f4f5',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <img
          src="/nakama-cat.png"
          alt="Nakama"
          style={{ position: 'absolute', top: '20px', right: '20px', width: '30px', height: '30px', objectFit: 'contain' }}
        />

        <div style={{ paddingRight: '44px' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
            Actualización de términos
          </h3>
          <span style={{ fontSize: '0.75rem', color: '#71717a' }}>
            Versión 2026-v1
          </span>
        </div>

        <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.55, color: '#a1a1aa' }}>
          Para seguir usando Nakama necesitamos que confirmes tu edad y aceptes la versión actual
          de los términos de servicio.
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            borderTop: '1px solid #1f1f24',
            borderBottom: '1px solid #1f1f24',
            padding: '16px 0',
          }}
        >
          <label style={estiloCasilla}>
            <input
              type="checkbox"
              checked={aceptaTerminos}
              onChange={(e) => setAceptaTerminos(e.target.checked)}
              style={{ marginTop: '3px', accentColor: 'var(--color-acento, #e63946)' }}
            />
            <span>
              He leído y acepto los{' '}
              <a href="/terminos" target="_blank" rel="noopener noreferrer" style={estiloEnlace}>
                Términos y Condiciones
              </a>{' '}
              y la{' '}
              <a href="/privacidad" target="_blank" rel="noopener noreferrer" style={estiloEnlace}>
                Política de Privacidad
              </a>
              .
            </span>
          </label>

          <label style={estiloCasilla}>
            <input
              type="checkbox"
              checked={edadConfirmada}
              onChange={(e) => setEdadConfirmada(e.target.checked)}
              style={{ marginTop: '3px', accentColor: 'var(--color-acento, #e63946)' }}
            />
            <span>Confirmo que tengo 13 años o más.</span>
          </label>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={handleAceptar}
            disabled={deshabilitado}
            style={{
              flex: 1,
              padding: '10px 16px',
              borderRadius: '3px',
              backgroundColor: 'var(--color-acento, #e63946)',
              color: '#0a0a0d',
              border: 'none',
              fontWeight: 700,
              cursor: deshabilitado ? 'not-allowed' : 'pointer',
              opacity: deshabilitado ? 0.45 : 1,
              transition: 'opacity 0.2s',
            }}
          >
            {guardando ? 'Guardando...' : 'Aceptar y continuar'}
          </button>

          <button
            type="button"
            onClick={() => signOut()}
            style={{
              padding: '10px 16px',
              borderRadius: '3px',
              backgroundColor: 'transparent',
              border: '1px solid #2e2e35',
              color: '#a1a1aa',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
            title="Cerrar sesión"
          >
            Salir
          </button>
        </div>
      </div>
    </div>
  )
}
