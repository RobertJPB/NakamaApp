import { IDomainEvent } from './IEventBus'

export interface ResenaCreadaEvent extends IDomainEvent {
  eventName: 'resena.creada'
  resenaId: string
  usuarioId: string
  animeId: string
  externalId?: string | null
}

export interface ResenaLikeadaEvent extends IDomainEvent {
  eventName: 'resena.likeada'
  resenaId: string
  autorId: string
  usuarioId: string
}

export interface PublicacionLikeadaEvent extends IDomainEvent {
  eventName: 'publicacion.likeada'
  publicacionId: string
  autorId: string
  usuarioId: string
}

export interface ComentarioCreadoEvent extends IDomainEvent {
  eventName: 'comentario.creado'
  tipo: string
  referenciaId: string
  autorId: string
  usuarioId: string
  contenido: string
}

export interface UsuarioSeguidoEvent extends IDomainEvent {
  eventName: 'usuario.seguido'
  seguidoId: string
  seguidorId: string
}
