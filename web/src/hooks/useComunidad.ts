import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { comunidadApi } from '../features/comunidad/api'

export function useComunidades(tipo?: string) {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['comunidades', tipo],
    queryFn: async () => {
      const params = tipo ? `?tipo=${tipo}` : ''
      const res = await comunidadApi.listar(params)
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
      const res = await comunidadApi.getDetalle(id)
      return res.data
    },
    enabled: !!id
  })

  const { data: publicacionesData, isLoading: isLoadingPublicaciones } = useQuery({
    queryKey: ['comunidad-publicaciones', id, seccion],
    queryFn: async () => {
      if (!id) return []
      const res = await comunidadApi.getPublicaciones(id, seccion ? `?seccion=${seccion}` : '')
      return Array.isArray(res.data.publicaciones) ? res.data.publicaciones : []
    },
    enabled: !!id
  })

  const { data: miembrosData, isLoading: isLoadingMiembros } = useQuery({
    queryKey: ['comunidad-miembros', id],
    queryFn: async () => {
      if (!id) return []
      const res = await comunidadApi.getMiembros(id)
      return Array.isArray(res.data) ? res.data : []
    },
    enabled: !!id
  })

  const { data: estadoMembresiaData } = useQuery({
    queryKey: ['comunidad-estado-membresia', id],
    queryFn: async () => {
      if (!id) return { esMiembro: false, solicitudPendiente: false, miRol: null }
      const res = await comunidadApi.getEstadoMembresia(id)
      return res.data
    },
    enabled: !!id
  })

  const { data: solicitudesData } = useQuery({
    queryKey: ['comunidad-solicitudes', id],
    queryFn: async () => {
      if (!id) return []
      try {
        const res = await comunidadApi.getSolicitudes(id)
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
    mutationFn: async (datos: Record<string, unknown>) => comunidadApi.publicar(id!, datos),
    onSuccess: invalidaDetalle
  })

  const votarMutation = useMutation({
    mutationFn: async (opcionId: string) => comunidadApi.votarEncuesta({ opcionId }),
    onSuccess: invalidaDetalle
  })

  const unirseMutation = useMutation({
    mutationFn: async (conInvitacion?: boolean) => {
      const res = await comunidadApi.unirse(id!, { conInvitacion })
      return res.data
    },
    onSuccess: invalidaDetalle
  })

  const responderSolicitudMutation = useMutation({
    mutationFn: async ({ solicitudId, aceptar }: { solicitudId: string, aceptar: boolean }) =>
      comunidadApi.responderSolicitud(id!, { solicitudId, aceptar }),
    onSuccess: invalidaDetalle
  })

  const salirMutation = useMutation({
    mutationFn: async () => comunidadApi.salir(id!),
    onSuccess: invalidaDetalle
  })

  const expulsarMutation = useMutation({
    mutationFn: async ({ usuarioId, banear }: { usuarioId: string, banear: boolean }) =>
      comunidadApi.expulsar(id!, usuarioId, { banear }),
    onSuccess: invalidaDetalle
  })

  const cambiarRolMutation = useMutation({
    mutationFn: async ({ usuarioId, rol }: { usuarioId: string, rol: string }) => comunidadApi.cambiarRol(id!, usuarioId, { rol }),
    onSuccess: invalidaDetalle
  })

  const eliminarPublicacionMutation = useMutation({
    mutationFn: async (pubId: string) => comunidadApi.eliminarPublicacionComunidad(pubId),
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
