import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { perfilApi, bibliotecaPerfilApi, resenasPerfilApi } from './api'

export const perfilKeys = {
  all: ['perfil'] as const,
  detalle: (username: string) => [...perfilKeys.all, username] as const,
  estadisticas: (username: string, period?: string) => [...perfilKeys.all, username, 'estadisticas', period] as const,
  actividad: (username: string) => [...perfilKeys.all, username, 'actividad'] as const,
  logros: (usuarioId: string) => ['logros', usuarioId] as const,
  seguidores: (usuarioId: string) => ['seguidores', usuarioId] as const,
  siguiendo: (usuarioId: string) => ['siguiendo', usuarioId] as const,
}

export const usePerfil = (usernameParam: string | undefined) => {
  const username = usernameParam ?? ''
  return useQuery({
    queryKey: perfilKeys.detalle(username),
    queryFn: () => perfilApi.getPerfil(username),
    retry: false,
    enabled: !!username
  })
}

export const useEstadisticasPerfil = (username: string, period?: string) => {
  return useQuery({
    queryKey: perfilKeys.estadisticas(username, period),
    queryFn: () => perfilApi.getEstadisticas(username, period),
    enabled: !!username
  })
}

export const useActividadPerfil = (username: string) => {
  return useQuery({
    queryKey: perfilKeys.actividad(username),
    queryFn: () => perfilApi.getActividad(username),
    enabled: !!username
  })
}

export const useLogrosPerfil = (usuarioId?: string) => {
  return useQuery({
    queryKey: perfilKeys.logros(usuarioId!),
    queryFn: () => perfilApi.getLogrosUsuario(usuarioId!),
    enabled: !!usuarioId
  })
}

export const useSeguirToggle = (usernameParam: string | undefined, usuarioIdParam: string | undefined) => {
  const username = usernameParam ?? ''
  const usuarioId = usuarioIdParam ?? ''
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => perfilApi.seguirUsuario(usuarioId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: perfilKeys.detalle(username) })
      const prev = queryClient.getQueryData(perfilKeys.detalle(username))
      queryClient.setQueryData(perfilKeys.detalle(username), (old: { esSeguido: boolean, totalSeguidores: number } | undefined) => {
        if (!old) return old
        return {
          ...old,
          esSeguido: !old.esSeguido,
          totalSeguidores: old.totalSeguidores + (old.esSeguido ? -1 : 1)
        }
      })
      return { prev }
    },
    onError: (err, variables, context) => {
      if (context?.prev) queryClient.setQueryData(perfilKeys.detalle(username), context.prev)
    }
  })
}

export const useEquiparLogro = (usernameParam: string | undefined) => {
  const username = usernameParam ?? ''
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (logroId: string | null) => perfilApi.equiparLogro(logroId),
    onSuccess: (updatedPerfil) => {
      queryClient.setQueryData(perfilKeys.detalle(username), updatedPerfil)
    }
  })
}

export const useBloquearUsuario = (usernameParam: string | undefined, usuarioIdParam: string | undefined) => {
  const username = usernameParam ?? ''
  const usuarioId = usuarioIdParam ?? ''
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => perfilApi.bloquearUsuario(usuarioId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: perfilKeys.detalle(username) })
      queryClient.invalidateQueries({ queryKey: ['bloqueados'] })
    }
  })
}

export const useBibliotecaPerfil = (usuarioId?: string) => {
  return useQuery({
    queryKey: ['biblioteca', usuarioId],
    queryFn: () => bibliotecaPerfilApi.getBiblioteca(usuarioId!),
    enabled: !!usuarioId
  })
}

export const useColumnasBiblioteca = (usuarioId?: string) => {
  return useQuery({
    queryKey: ['columnas-biblioteca', usuarioId],
    queryFn: () => bibliotecaPerfilApi.getColumnas(usuarioId!),
    enabled: !!usuarioId
  })
}

export const useActualizarColumnas = (usuarioId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (columnas: { id: string; nombre: string }[]) => bibliotecaPerfilApi.actualizarColumnas(columnas),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['columnas-biblioteca', usuarioId] })
    }
  })
}

export const useEliminarResena = (usuarioId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (resenaId: string) => resenasPerfilApi.eliminarResena(resenaId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resenas-usuario', usuarioId] })
    }
  })
}
