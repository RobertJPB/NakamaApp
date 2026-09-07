import { useState, useCallback } from 'react'
import { useAuth } from './useAuth'

const API_URL = import.meta.env.VITE_API_URL

export function useRecordatorios() {
  const { session } = useAuth()
  const [recordatorios, setRecordatorios] = useState<string[]>([])
  const [cargando, setCargando] = useState(false)

  const fetchRecordatorios = useCallback(async () => {
    if (!session?.access_token) return
    try {
      setCargando(true)
      const res = await fetch(`${API_URL}/api/recordatorios/mis-recordatorios`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      })
      if (!res.ok) throw new Error('Error al obtener recordatorios')
      const data = await res.json()
      setRecordatorios(data.map((r: any) => r.externalId))
    } catch (error) {
      console.error(error)
    } finally {
      setCargando(false)
    }
  }, [session])

  const toggleRecordatorio = async (externalId: string, titulo: string, imagenUrl?: string, fechaEstreno?: string) => {
    if (!session?.access_token) return false
    
    // Actualización optimista
    const teniaRecordatorio = recordatorios.includes(externalId)
    setRecordatorios(prev => 
      teniaRecordatorio ? prev.filter(id => id !== externalId) : [...prev, externalId]
    )

    try {
      const res = await fetch(`${API_URL}/api/recordatorios/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ externalId, titulo, imagenUrl, fechaEstreno })
      })

      if (!res.ok) throw new Error('Error al alternar recordatorio')
      const data = await res.json()
      
      // Sincronizar estado real si falló la optimista o difiere
      if (data.activo !== !teniaRecordatorio) {
        setRecordatorios(prev => 
          data.activo ? [...new Set([...prev, externalId])] : prev.filter(id => id !== externalId)
        )
      }
      return data.activo
    } catch (error) {
      console.error(error)
      // Revertir en caso de error
      setRecordatorios(prev => 
        teniaRecordatorio ? [...prev, externalId] : prev.filter(id => id !== externalId)
      )
      return teniaRecordatorio
    }
  }

  return {
    recordatorios,
    cargando,
    fetchRecordatorios,
    toggleRecordatorio,
    tieneRecordatorio: (externalId: string) => recordatorios.includes(externalId)
  }
}
