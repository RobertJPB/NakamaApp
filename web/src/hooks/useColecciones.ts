import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/axios'

export function useColeccionesEditoriales() {
  const { data: colecciones = [], isLoading } = useQuery({
    queryKey: ['colecciones', 'editoriales'],
    queryFn: async () => {
      const res = await api.get('/api/colecciones/editoriales')
      return Array.isArray(res.data) ? res.data : []
    },
    staleTime: 5 * 60 * 1000
  })
  return { colecciones, cargando: isLoading }
}

export function useColeccionDetalle(id: string | undefined) {
  const { data: coleccion = null, isLoading } = useQuery({
    queryKey: ['coleccion', id],
    queryFn: async () => {
      if (!id) return null
      const res = await api.get(`/api/colecciones/${id}`)
      return res.data
    },
    enabled: !!id
  })
  return { coleccion, cargando: isLoading }
}

export function useColeccionesUsuario(usuarioId: string | null) {
  const queryClient = useQueryClient()
  
  const { data: colecciones = [], isLoading } = useQuery({
    queryKey: ['colecciones', 'usuario', usuarioId],
    queryFn: async () => {
      if (!usuarioId) return []
      const res = await api.get(`/api/colecciones/usuario/${usuarioId}`)
      return Array.isArray(res.data) ? res.data : []
    },
    enabled: !!usuarioId
  })

  const crearMutation = useMutation({
    mutationFn: async ({ titulo, descripcion }: { titulo: string, descripcion?: string }) => {
      await api.post('/api/colecciones', { titulo, descripcion })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['colecciones', 'usuario', usuarioId] })
    }
  })

  return { 
    colecciones, 
    cargando: isLoading, 
    crear: async (titulo: string, descripcion?: string) => {
      await crearMutation.mutateAsync({ titulo, descripcion })
    }
  }
}
