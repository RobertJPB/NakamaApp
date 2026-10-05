import { Comunidad } from '../entities/Comunidad'

export interface IComunidadRepository {
  // ─── CRUD ──────────────────────────────────────────────────────────────────
  findById(id: string): Promise<Comunidad | null>
  findMany(tipo?: string, page?: number, limit?: number): Promise<Comunidad[]>
  create(data: Partial<Comunidad>): Promise<Comunidad>
  update(id: string, data: Partial<Comunidad>): Promise<Comunidad>
  delete(id: string): Promise<void>
  buscar(q: string): Promise<Record<string, any>[]>

  // ─── Membresía ─────────────────────────────────────────────────────────────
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
  listarMiembros(comunidadId: string): Promise<Record<string, any>[]>

  // ─── Solicitudes ───────────────────────────────────────────────────────────
  crearSolicitud(usuarioId: string, comunidadId: string): Promise<void>
  obtenerSolicitudes(comunidadId: string): Promise<Record<string, any>[]>
  obtenerSolicitud(solicitudId: string): Promise<Record<string, any> | null>
  actualizarSolicitud(solicitudId: string, estado: string): Promise<void>

  // ─── Publicaciones ─────────────────────────────────────────────────────────
  listarPublicaciones(
    comunidadId: string,
    seccion?: string,
    page?: number,
    limit?: number,
    usuarioId?: string,
    blockedIds?: string[]
  ): Promise<Record<string, any>[]>
  crearPublicacion(dto: Record<string, any>): Promise<Record<string, any>>
  obtenerPublicacion(pubId: string): Promise<Record<string, any> | null>
  eliminarPublicacionById(pubId: string): Promise<void>
  editarPublicacionById(pubId: string, contenido: string): Promise<void>
  crearComentarioPub(pubId: string, usuarioId: string, contenido: string): Promise<Record<string, any>>

  // ─── Encuestas ─────────────────────────────────────────────────────────────
  obtenerOpcionEncuesta(opcionId: string): Promise<Record<string, any> | null>
  haVotadoEncuesta(publicacionId: string, usuarioId: string): Promise<boolean>
  registrarVotoEncuesta(opcionId: string, usuarioId: string): Promise<void>
}
