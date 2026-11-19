import { Comunidad } from '../entities/Comunidad'

export interface MiembroDTO {
  usuarioId: string
  comunidadId: string
  rol: string
  unidoEn: Date
  usuario: {
    id: string
    username: string
    nombreDisplay: string | null
    avatarUrl: string | null
  }
}

export interface SolicitudDTO {
  id: string
  usuarioId: string
  comunidadId: string
  estado: string
  creadoEn: Date
  usuario?: {
    id: string
    username: string
    nombreDisplay: string | null
    avatarUrl: string | null
  }
}

export interface PublicacionDTO {
  id: string
  tipo: string
  titulo?: string | null
  contenido?: string | null
  imagenUrl?: string | null
  creadoEn: Date
  usuarioId: string
  comunidadId?: string | null
  seccion?: string | null
  usuario: {
    id: string
    username: string
    nombreDisplay: string | null
    avatarUrl: string | null
  }
  _count?: {
    reacciones?: number
    comentarios?: number
  }
  reacciones?: unknown[]
  opciones?: unknown[]
}

export interface OpcionEncuestaDTO {
  id: string
  publicacionId: string
  texto: string
  votos: number
}

// ─── Interfaces Segregadas (ISP) ──────────────────────────────────────────

export interface IComunidadCrudRepository {
  findById(id: string): Promise<Comunidad | null>
  findMany(tipo?: string, page?: number, limit?: number): Promise<Comunidad[]>
  create(data: Partial<Comunidad>): Promise<Comunidad>
  update(id: string, data: Partial<Comunidad>): Promise<Comunidad>
  delete(id: string): Promise<void>
  buscar(q: string): Promise<Comunidad[]>
}

export interface IComunidadMembresiaRepository {
  esMiembro(usuarioId: string, comunidadId: string): Promise<boolean>
  isBanned(usuarioId: string, comunidadId: string): Promise<boolean>
  obtenerRolMiembro(usuarioId: string, comunidadId: string): Promise<{ rol: string } | null>
  agregarMiembro(usuarioId: string, comunidadId: string): Promise<void>
  eliminarMiembro(usuarioId: string, comunidadId: string): Promise<void>
  banearUsuario(usuarioId: string, comunidadId: string): Promise<void>
  actualizarRol(usuarioId: string, comunidadId: string, rol: string): Promise<void>
  obtenerEstadoMembresia(
    usuarioId: string | undefined,
    comunidadId: string
  ): Promise<{ esMiembro: boolean; solicitudPendiente: boolean; miRol: string | null }>
  /** @deprecated Use SalirComunidad use case instead */
  salir(usuarioId: string, comunidadId: string): Promise<void>
  listarMiembros(comunidadId: string): Promise<MiembroDTO[]>
}

export interface IComunidadSolicitudesRepository {
  crearSolicitud(usuarioId: string, comunidadId: string): Promise<void>
  obtenerSolicitudes(comunidadId: string): Promise<SolicitudDTO[]>
  obtenerSolicitud(solicitudId: string): Promise<SolicitudDTO | null>
  actualizarSolicitud(solicitudId: string, estado: string): Promise<void>
}

export interface CrearPublicacionComunidadDTO {
  comunidadId: string
  usuarioId: string
  tipo?: string
  /** Pestaña de la comunidad (Debate, Teoría, Fanart): se guarda en `tema` */
  seccion?: string
  titulo?: string
  contenido?: string
  imagenUrl?: string
  resenaId?: string
  /** Solo para encuestas: el texto de cada opción */
  opciones?: string[]
}

export interface IComunidadPublicacionesRepository {
  listarPublicaciones(
    comunidadId: string,
    seccion?: string,
    page?: number,
    limit?: number,
    usuarioId?: string,
    blockedIds?: string[]
  ): Promise<PublicacionDTO[]>
  crearPublicacion(dto: CrearPublicacionComunidadDTO): Promise<PublicacionDTO>
  obtenerPublicacion(pubId: string): Promise<PublicacionDTO | null>
  eliminarPublicacionById(pubId: string): Promise<void>
  editarPublicacionById(pubId: string, contenido?: string | null): Promise<void>
  crearComentarioPub(pubId: string, usuarioId: string, contenido?: string | null): Promise<unknown>
}

export interface IComunidadEncuestasRepository {
  obtenerOpcionEncuesta(opcionId: string): Promise<OpcionEncuestaDTO | null>
  haVotadoEncuesta(publicacionId: string, usuarioId: string): Promise<boolean>
  registrarVotoEncuesta(opcionId: string, usuarioId: string): Promise<void>
}

export interface IComunidadRepository
  extends
    IComunidadCrudRepository,
    IComunidadMembresiaRepository,
    IComunidadSolicitudesRepository,
    IComunidadPublicacionesRepository,
    IComunidadEncuestasRepository {}
