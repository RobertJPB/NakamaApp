import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from './useAuth'
import { recordatoriosApi } from '../features/shared/miscApi'

export function useRecordatorios() {
  const { estaAutenticado } = useAuth()
  const queryClient = useQueryClient()

  const { data: recordatorios = [], isLoading, refetch } = useQuery({
    queryKey: ['recordatorios'],
    queryFn: async () => {
      const res = await recordatoriosApi.getMisRecordatorios()
      return res.data.map((r: { externalId: string }) => r.externalId)
    },
    enabled: !!estaAutenticado
  })

  const toggleMutation = useMutation({
    mutationFn: async ({ externalId, titulo, imagenUrl, fechaEstreno }: { externalId: string, titulo: string, imagenUrl?: string, fechaEstreno?: string }) => {
      const res = await recordatoriosApi.toggle({ 
        externalId, 
        titulo, 
        imagenUrl, 
        fechaEstreno 
      })
      return { externalId, activo: res.data.activo }
    },
    onMutate: async ({ externalId }) => {
      await queryClient.cancelQueries({ queryKey: ['recordatorios'] })
      const prev = queryClient.getQueryData<string[]>(['recordatorios']) || []
      
      const teniaRecordatorio = prev.includes(externalId)
      queryClient.setQueryData(['recordatorios'], 
        teniaRecordatorio ? prev.filter(id => id !== externalId) : [...prev, externalId]
      )
      return { prev, teniaRecordatorio }
    },
    onError: (err, variables, context) => {
      if (context?.prev) queryClient.setQueryData(['recordatorios'], context.prev)
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['recordatorios'], (prev: string[] = []) => 
        data.activo ? [...new Set([...prev, data.externalId])] : prev.filter(id => id !== data.externalId)
      )
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['recordatorios'] })
    }
  })

  return {
    recordatorios,
    cargando: isLoading,
    fetchRecordatorios: refetch,
    toggleRecordatorio: async (externalId: string, titulo: string, imagenUrl?: string, fechaEstreno?: string) => {
      if (!estaAutenticado) return false
      
      const prev = queryClient.getQueryData<string[]>(['recordatorios']) || []
      const teniaRecordatorio = prev.includes(externalId)
      
      toggleMutation.mutate({ externalId, titulo, imagenUrl, fechaEstreno })
      
      return !teniaRecordatorio
    },
    tieneRecordatorio: (externalId: string) => recordatorios.includes(externalId)
  }
}
