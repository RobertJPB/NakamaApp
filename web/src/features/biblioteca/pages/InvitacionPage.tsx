import React, { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useParams, useNavigate } from 'react-router-dom'
import { bibliotecaApi } from '../api'
import { Layout } from '../../../components/shared/Layout'

export const InvitacionPage: React.FC = () => {
  const { columnaId } = useParams<{ columnaId: string }>()
  const navigate = useNavigate()
  const [mensaje, setMensaje] = useState('Procesando invitación...')
  const [error, setError] = useState(false)

  const aceptarMutation = useMutation({
    mutationFn: async (id: string) => {
      await bibliotecaApi.aceptarInvitacion(id)
    },
    onSuccess: () => {
      setMensaje('¡Invitación aceptada con éxito! Redirigiendo a tus listas...')
      setTimeout(() => navigate('/mi-lista'), 2000)
    },
    onError: (error: unknown) => {
      const err = error as { response?: { data?: { error?: string; mensaje?: string } } }
      setError(true)
      setMensaje(err.response?.data?.error || err.response?.data?.mensaje || 'Error al aceptar la invitación.')
    }
  })

  useEffect(() => {
    if (columnaId && !aceptarMutation.isPending && !aceptarMutation.isSuccess && !error) {
      aceptarMutation.mutate(columnaId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnaId])

  return (
    <Layout>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px' }}>
        <h2 style={{ color: error ? '#ff4757' : '#2ed573' }}>{error ? 'Error' : 'Invitación'}</h2>
        <p style={{ color: 'var(--color-texto)', fontSize: '1.2rem' }}>{mensaje}</p>
        {error && (
          <button 
            onClick={() => navigate('/mi-lista')}
            style={{ 
              marginTop: '16px', padding: '8px 16px', background: 'var(--color-acento)', 
              border: 'none', borderRadius: '8px', color: '#1f2124', fontWeight: 'bold', cursor: 'pointer' 
            }}
          >
            Volver a Mi Tablero
          </button>
        )}
      </div>
    </Layout>
  )
}
