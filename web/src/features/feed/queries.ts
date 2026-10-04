import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { feedApi } from './api'
import { perfilApi } from '../perfil/api'

export const feedKeys = {
  all: ['feed'] as const,
  sugeridos: ['sugeridos'] as const,
  buscarAnime: (query: string) => ['buscarAnime', query] as const,
  comentarios: (tipo: 'resena' | 'publicacion', id: string) => ['comentarios', tipo, id] as const
}

export const useSugeridos = () => {
  return useQuery({
    queryKey: feedKeys.sugeridos,
    queryFn: feedApi.getSugeridos,
  })
}

export const useBuscarAnimeFeed = (query: string) => {
  return useQuery({
    queryKey: feedKeys.buscarAnime(query),
    queryFn: () => feedApi.buscarAnime(query),
    enabled: query.length > 2
  })
}

export const useComentariosFeed = (tipo: 'resena' | 'publicacion', id: string, page = 1) => {
  return useQuery({
    queryKey: [...feedKeys.comentarios(tipo, id), page],
    queryFn: () => feedApi.getComentarios(tipo, id, page),
    enabled: !!id
  })
}

export const useVotarEncuesta = () => {
  return useMutation({
    mutationFn: (opcionId: string) => feedApi.votarEncuesta(opcionId)
  })
}

export const useEditarPublicacion = () => {
  return useMutation({
    mutationFn: ({ id, contenido }: { id: string, contenido: string }) => feedApi.editarPublicacion(id, contenido)
  })
}

export const useEliminarItemFeed = () => {
  return useMutation({
    mutationFn: ({ tipo, id }: { tipo: 'resena' | 'publicacion', id: string }) => feedApi.eliminarItemFeed(tipo, id)
  })
}

export const useReportarItem = () => {
  return useMutation({
    mutationFn: ({ entidadId, tipoEntidad, razon }: { entidadId: string, tipoEntidad: string, razon: string }) => feedApi.reportarItem(entidadId, tipoEntidad, razon)
  })
}

export const useToggleLikeItem = () => {
  return useMutation({
    mutationFn: ({ tipo, id }: { tipo: 'resena' | 'publicacion', id: string }) => feedApi.toggleLike(tipo, id)
  })
}

export const useComentarItem = () => {
  return useMutation({
    mutationFn: ({ tipo, id, contenido, padreId }: { tipo: 'resena' | 'publicacion', id: string, contenido: string, padreId?: string }) => feedApi.comentar(tipo, id, contenido, padreId)
  })
}

export const useEliminarComentarioItem = () => {
  return useMutation({
    mutationFn: ({ tipo, id, commentId }: { tipo: 'resena' | 'publicacion', id: string, commentId: string }) => feedApi.eliminarComentario(tipo, id, commentId)
  })
}

export const useCrearResena = () => {
  return useMutation({
    mutationFn: (payload: { animeId: string, contenido: string, calificacion?: number, contieneSpoilers?: boolean }) => feedApi.crearResena(payload)
  })
}

// Reuse the follow toggle from perfil api so we don't duplicate code
export const useSeguirToggleFeed = () => {
  return useMutation({
    mutationFn: (targetId: string) => perfilApi.seguirUsuario(targetId)
  })
}
