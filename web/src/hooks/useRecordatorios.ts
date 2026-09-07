import { useState, useCallback } from 'react'
import { useAuth } from './useAuth'
import { api } from '../lib/axios'

export function useRecordatorios() {
  const { estaAutenticado } = useAuth()
  const [recordatorios, setRecordatorios] = useState<string[]>([])
  const [cargando, setCargando] = useState(false)

  const fetchRecordatorios = useCallback(async () => {
    if (!estaAutenticado) return
    try {
      setCargando(true)
      const res = await api.get('/api/recordatorios/mis-recordatorios')
      setRecordatorios(res.data.map((r: any) => r.externalId))
    } catch (error) {
      console.error(error)
    } finally {
      setCargando(false)
    }
  }, [estaAutenticado])

  const toggleRecordatorio = async (externalId: string, titulo: string, imagenUrl?: string, fechaEstreno?: string) => {
    if (!estaAutenticado) return false
    
    // Actualización optimista
    const teniaRecordatorio = recordatorios.includes(externalId)
    setRecordatorios(prev => 
      teniaRecordatorio ? prev.filter(id => id !== externalId) : [...prev, externalId]
    )

    try {
      const res = await api.post('/api/recordatorios/toggle', { 
        externalId, 
        titulo, 
        imagenUrl, 
        fechaEstreno 
      })
      
      const data = res.data
      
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
