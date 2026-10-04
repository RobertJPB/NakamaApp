import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/axios'

export function useComunidades(tipo?: string) {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['comunidades', tipo],
    queryFn: async () => {
      const params = tipo ? `?tipo=${tipo}` : ''
      const res = await api.get(`/api/comunidades${params}`)
      return Array.isArray(res.data) ? res.data : []
    }
  })

  return { 
    comunidades: data ?? [], 
    cargando: isLoading, 
    recargar: () => queryClient.invalidateQueries({ queryKey: ['comunidades'] }) 
  }
}

export function useComunidadDetalle(id: string | undefined, seccion?: string) {
  const queryClient = useQueryClient()

  const { data: comunidad, isLoading: isLoadingComunidad } = useQuery({
    queryKey: ['comunidad', id],
    queryFn: async () => {
      if (!id) return null
      const res = await api.get(`/api/comunidades/${id}`)
      return res.data
    },
    enabled: !!id
  })

  const { data: publicacionesData, isLoading: isLoadingPublicaciones } = useQuery({
    queryKey: ['comunidad-publicaciones', id, seccion],
    queryFn: async () => {
      if (!id) return []
      const res = await api.get(`/api/comunidades/${id}/publicaciones${seccion ? `?seccion=${seccion}` : ''}`)
      return Array.isArray(res.data.publicaciones) ? res.data.publicaciones : []
    },
    enabled: !!id
  })

  const { data: miembrosData, isLoading: isLoadingMiembros } = useQuery({
    queryKey: ['comunidad-miembros', id],
    queryFn: async () => {
      if (!id) return []
      const res = await api.get(`/api/comunidades/${id}/miembros`)
      return Array.isArray(res.data) ? res.data : []
    },
    enabled: !!id
  })

  const { data: estadoMembresiaData } = useQuery({
    queryKey: ['comunidad-estado-membresia', id],
    queryFn: async () => {
      if (!id) return { esMiembro: false, solicitudPendiente: false, miRol: null }
      const res = await api.get(`/api/comunidades/${id}/estado-membresia`)
      return res.data
    },
    enabled: !!id
  })

  const { data: solicitudesData } = useQuery({
    queryKey: ['comunidad-solicitudes', id],
    queryFn: async () => {
      if (!id) return []
      try {
        const res = await api.get(`/api/comunidades/${id}/solicitudes`)
        return Array.isArray(res.data) ? res.data : []
      } catch {
        return []
      }
    },
    enabled: !!id && (miembrosData?.some((m: { usuario?: { id?: string }, rol?: string }) => m.rol === 'admin' || m.rol === 'moderador') ?? true)
  })

  const cargando = isLoadingComunidad || isLoadingPublicaciones || isLoadingMiembros

  const invalidaDetalle = () => {
    queryClient.invalidateQueries({ queryKey: ['comunidad', id] })
    queryClient.invalidateQueries({ queryKey: ['comunidad-publicaciones', id] })
    queryClient.invalidateQueries({ queryKey: ['comunidad-miembros', id] })
    queryClient.invalidateQueries({ queryKey: ['comunidad-solicitudes', id] })
    queryClient.invalidateQueries({ queryKey: ['comunidad-estado-membresia', id] })
  }

  const publicarMutation = useMutation({
    mutationFn: async (datos: Record<string, unknown>) => api.post(`/api/comunidades/${id}/publicar`, datos),
    onSuccess: invalidaDetalle
  })

  const votarMutation = useMutation({
    mutationFn: async (opcionId: string) => api.post(`/api/comunidades/votar-encuesta`, { opcionId }),
    onSuccess: invalidaDetalle
  })

  const unirseMutation = useMutation({
    mutationFn: async (conInvitacion?: boolean) => {
      const res = await api.post(`/api/comunidades/${id}/unirse`, { conInvitacion })
      return res.data
    },
    onSuccess: invalidaDetalle
  })

  const responderSolicitudMutation = useMutation({
    mutationFn: async ({ solicitudId, aceptar }: { solicitudId: string, aceptar: boolean }) =>
      api.post(`/api/comunidades/${id}/solicitudes/responder`, { solicitudId, aceptar }),
    onSuccess: invalidaDetalle
  })

  const salirMutation = useMutation({
    mutationFn: async () => api.post(`/api/comunidades/${id}/salir`),
    onSuccess: invalidaDetalle
  })

  const expulsarMutation = useMutation({
    mutationFn: async ({ usuarioId, banear }: { usuarioId: string, banear: boolean }) =>
      api.delete(`/api/comunidades/${id}/miembros/${usuarioId}`, { data: { banear } }),
    onSuccess: invalidaDetalle
  })

  const cambiarRolMutation = useMutation({
    mutationFn: async ({ usuarioId, rol }: { usuarioId: string, rol: string }) => api.patch(`/api/comunidades/${id}/miembros/${usuarioId}/rol`, { rol }),
    onSuccess: invalidaDetalle
  })

  const eliminarPublicacionMutation = useMutation({
    mutationFn: async (pubId: string) => api.delete(`/api/comunidades/publicaciones/${pubId}`),
    onSuccess: invalidaDetalle
  })

  return { 
    comunidad: comunidad ?? null, 
    publicaciones: publicacionesData ?? [], 
    miembros: miembrosData ?? [], 
    solicitudes: solicitudesData ?? [],
    estadoMembresia: estadoMembresiaData ?? { esMiembro: false, solicitudPendiente: false, miRol: null },
    cargando, 
    publicar: (datos: Record<string, unknown>) => publicarMutation.mutateAsync(datos),
    unirse: (conInvitacion?: boolean) => unirseMutation.mutateAsync(conInvitacion),
    responderSolicitud: (solicitudId: string, aceptar: boolean) => responderSolicitudMutation.mutateAsync({ solicitudId, aceptar }),
    salir: () => salirMutation.mutateAsync(),
    votar: (opcionId: string) => votarMutation.mutateAsync(opcionId),
    expulsar: (usuarioId: string, banear = false) => expulsarMutation.mutateAsync({ usuarioId, banear }),
    cambiarRol: (usuarioId: string, rol: string) => cambiarRolMutation.mutateAsync({ usuarioId, rol }),
    eliminarPublicacion: (pubId: string) => eliminarPublicacionMutation.mutateAsync(pubId)
  }
}
