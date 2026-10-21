import { Usuario } from '../entities/Usuario'

export type UsuarioPerfilRaw = Usuario & {
  logroDestacado?: unknown
  _count?: { seguidores: number; siguiendo: number; lista: number; resenas: number }
}

export type SeguidorResumen = Pick<
  Usuario,
  'id' | 'username' | 'nombreDisplay' | 'avatarUrl' | 'bio'
>

export type SeguidorRaw = {
  seguidor?: SeguidorResumen
  seguido?: SeguidorResumen
}

export type UsuarioSugerido = Pick<
  Usuario,
  'id' | 'username' | 'nombreDisplay' | 'avatarUrl' | 'marcoUrl' | 'bio'
>

export type UsuarioBloqueadoResumen = Pick<
  Usuario,
  'id' | 'username' | 'nombreDisplay' | 'avatarUrl'
>

export type ActividadResenaItem = {
  id: string
  usuarioId: string
  usuario: {
    id: string
    username: string
    nombreDisplay: string
    avatarUrl?: string | null
    marcoUrl?: string | null
  }
  anime: { titulo: string; externalId: string; imagenUrl?: string | null }
  calificacion: number
  contenido?: string | null
  etiquetas?: string[]
  fechaVisto?: string | Date | null
  creadoEn: string | Date
  totalLikes: number
  totalComentarios: number
  reacciones?: { id: string }[]
  comentarios?: unknown[]
}

export type ActividadPublicacionItem = {
  id: string
  tipo: string
  usuarioId: string
  usuario: {
    id: string
    username: string
    nombreDisplay: string
    avatarUrl?: string | null
    marcoUrl?: string | null
  }
  comunidadId?: string | null
  comunidad?: { id?: string; nombre: string; imagenUrl?: string | null } | null
  titulo?: string | null
  contenido?: string | null
  imagenUrl?: string | null
  seccion?: string | null
  resena?: {
    id: string
    calificacion: number
    anime: { id?: string; titulo: string; externalId: string; imagenUrl?: string | null }
  } | null
  resenaPersonaje?: {
    id: string
    personaje: { nombre?: string; imagenUrl?: string | null }
    anime: { titulo: string; externalId: string }
    calificacion: number
    contenido?: string | null
    contieneSpoiler?: boolean
  } | null
  opciones?: { id: string; texto: string; votos: number; votosUsuarios?: { usuarioId: string }[] }[]
  creadoEn: string | Date
  totalLikes: number
  totalComentarios: number
  reacciones?: unknown[]
  comentarios?: unknown[]
}

// ─── Interfaces Segregadas (ISP) ──────────────────────────────────────────

export interface ExportarDatosResult {
  resenas: unknown[]
  biblioteca: unknown[]
  listas: unknown[]
}

export interface IUsuarioCrudRepository {
  findById(id: string): Promise<Usuario | null>
  findByUsername(username: string): Promise<Usuario | null>
  findByStripeCustomerId(customerId: string): Promise<Usuario | null>
  create(data: Partial<Usuario>): Promise<Usuario>
  update(id: string, data: Partial<Usuario>): Promise<Usuario>
  delete(id: string): Promise<void>
  buscarUsuarios(q: string): Promise<Partial<Usuario>[]>
  aceptarTerminos(userId: string, version: string, fecha: Date): Promise<Usuario>
  exportarDatos(userId: string): Promise<ExportarDatosResult>
}

export interface IUsuarioSocialRepository {
  getSeguidores(usuarioId: string): Promise<Usuario[]>
  getSiguiendo(usuarioId: string): Promise<Usuario[]>
  toggleSeguir(
    seguidorId: string,
    seguidoId: string
  ): Promise<{ accion: 'seguido' | 'dejado' | 'pendiente' }>
  obtenerEstadoSeguimiento(seguidorId: string, seguidoId: string): Promise<string | undefined>
  findSeguidores(id: string): Promise<SeguidorRaw[]>
  findSiguiendo(id: string): Promise<SeguidorRaw[]>
  findSeguidoIds(seguidorId: string): Promise<string[]>
  findSugeridos(excludedIds: string[], take: number): Promise<UsuarioSugerido[]>
}

export interface IUsuarioPerfilRepository {
  findByIdRaw(id: string): Promise<UsuarioPerfilRaw | null>
  findPerfilPorUsername(username: string): Promise<UsuarioPerfilRaw | null>
  findActividad(
    usuarioId: string,
    viewerId: string | undefined,
    cursor: string | null,
    limit: number
  ): Promise<{ publicaciones: ActividadPublicacionItem[]; resenas: ActividadResenaItem[] }>
}

export interface IUsuarioBloqueosRepository {
  bloquearUsuario(bloqueadorId: string, bloqueadoId: string): Promise<void>
  desbloquearUsuario(bloqueadorId: string, bloqueadoId: string): Promise<void>
  getBloqueados(usuarioId: string): Promise<string[]>
  listarBloqueados(usuarioId: string): Promise<UsuarioBloqueadoResumen[]>
}

export interface IUsuarioDispositivoRepository {
  upsertDispositivo(
    usuarioId: string,
    fcmToken: string,
    plataforma?: string,
    modelo?: string
  ): Promise<unknown>
}

export interface IUsuarioRepository
  extends
    IUsuarioCrudRepository,
    IUsuarioSocialRepository,
    IUsuarioPerfilRepository,
    IUsuarioBloqueosRepository,
    IUsuarioDispositivoRepository {}
