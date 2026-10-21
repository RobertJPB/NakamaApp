import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, LogOut } from 'lucide-react'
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
        terminosVersion: '2026-v1',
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

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(6px)',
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
          backgroundColor: 'var(--color-superficie, #1a1a24)',
          border: '1px solid var(--color-borde, rgba(255, 255, 255, 0.1))',
          borderRadius: '16px',
          maxWidth: '480px',
          width: '100%',
          padding: '24px',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
          color: 'var(--color-texto, #ffffff)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              backgroundColor: 'rgba(230, 57, 70, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-acento, #e63946)',
            }}
          >
            <ShieldCheck size={24} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600 }}>
              Actualización de Términos Legales
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--color-texto-secundario, #a0a0b0)' }}>
              Versión vigente: 2026-v1
            </span>
          </div>
        </div>

        <p
          style={{
            margin: 0,
            fontSize: '0.9rem',
            lineHeight: 1.5,
            color: 'var(--color-texto-secundario, #c0c0d0)',
          }}
        >
          Para continuar usando Nakama conforme a la normativa de protección de datos y privacidad,
          necesitamos que confirmes tu edad y aceptes la última versión de nuestros términos de servicio.
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            backgroundColor: 'rgba(255, 255, 255, 0.03)',
            padding: '14px',
            borderRadius: '10px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
          }}
        >
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '0.85rem',
              cursor: 'pointer',
              lineHeight: 1.4,
            }}
          >
            <input
              type="checkbox"
              checked={aceptaTerminos}
              onChange={(e) => setAceptaTerminos(e.target.checked)}
              style={{ marginTop: '3px' }}
            />
            <span>
              He leído y acepto los{' '}
              <Link to="/terminos" target="_blank" style={{ color: 'var(--color-acento, #e63946)' }}>
                Términos y Condiciones
              </Link>{' '}
              y la{' '}
              <Link to="/privacidad" target="_blank" style={{ color: 'var(--color-acento, #e63946)' }}>
                Política de Privacidad
              </Link>
              .
            </span>
          </label>

          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '0.85rem',
              cursor: 'pointer',
              lineHeight: 1.4,
            }}
          >
            <input
              type="checkbox"
              checked={edadConfirmada}
              onChange={(e) => setEdadConfirmada(e.target.checked)}
              style={{ marginTop: '3px' }}
            />
            <span>Confirmo que tengo 13 años o más.</span>
          </label>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
          <button
            type="button"
            onClick={handleAceptar}
            disabled={!aceptaTerminos || !edadConfirmada || guardando}
            style={{
              flex: 1,
              padding: '10px 16px',
              borderRadius: '8px',
              backgroundColor: 'var(--color-acento, #e63946)',
              color: '#ffffff',
              border: 'none',
              fontWeight: 600,
              cursor: (!aceptaTerminos || !edadConfirmada || guardando) ? 'not-allowed' : 'pointer',
              opacity: (!aceptaTerminos || !edadConfirmada || guardando) ? 0.6 : 1,
              transition: 'opacity 0.2s',
            }}
          >
            {guardando ? 'Guardando...' : 'Aceptar y continuar'}
          </button>

          <button
            type="button"
            onClick={() => signOut()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 14px',
              borderRadius: '8px',
              backgroundColor: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: 'var(--color-texto-secundario, #a0a0b0)',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
            title="Cerrar sesión"
          >
            <LogOut size={16} />
            Salir
          </button>
        </div>
      </div>
    </div>
  )
}
