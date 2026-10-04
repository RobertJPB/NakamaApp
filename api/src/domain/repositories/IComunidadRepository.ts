import { Comunidad } from '../entities/Comunidad'

export interface IComunidadRepository {
  isBanned(usuarioId: string, comunidadId: string): Promise<boolean>
  crearSolicitud(usuarioId: string, comunidadId: string): Promise<void>
  agregarMiembro(usuarioId: string, comunidadId: string): Promise<void>
  obtenerRolMiembro(usuarioId: string, comunidadId: string): Promise<{ rol: string } | null>
  eliminarMiembro(usuarioId: string, comunidadId: string): Promise<void>
  banearUsuario(usuarioId: string, comunidadId: string): Promise<void>
  actualizarRol(usuarioId: string, comunidadId: string, rol: string): Promise<void>

  findById(id: string): Promise<Comunidad | null>
  findMany(tipo?: string, page?: number, limit?: number): Promise<Comunidad[]>
  create(data: Partial<Comunidad>): Promise<Comunidad>
  update(id: string, data: Partial<Comunidad>): Promise<Comunidad>
  delete(id: string): Promise<void>
  unirse(usuarioId: string, comunidadId: string, conInvitacion?: boolean): Promise<{ estado: 'unido' | 'pendiente' }>
  salir(usuarioId: string, comunidadId: string): Promise<void>
  esMiembro(usuarioId: string, comunidadId: string): Promise<boolean>
  listarSolicitudes(comunidadId: string, adminId: string): Promise<Record<string, unknown>[]>
  responderSolicitud(comunidadId: string, solicitudId: string, adminId: string, aceptar: boolean): Promise<void>
  obtenerEstadoMembresia(
    usuarioId: string | undefined,
    comunidadId: string
  ): Promise<{ esMiembro: boolean; solicitudPendiente: boolean; miRol: string | null }>

  buscar(q: string): Promise<Record<string, unknown>[]>
  listarPublicaciones(
    comunidadId: string,
    seccion?: string,
    page?: number,
    limit?: number,
    usuarioId?: string,
    blockedIds?: string[]
  ): Promise<Record<string, unknown>[]>
  crearPublicacion(dto: Record<string, any>): Promise<Record<string, unknown>>
  eliminarPublicacion(pubId: string, usuarioId: string): Promise<void>
  editarPublicacion(
    pubId: string,
    usuarioId: string,
    contenido: string
  ): Promise<Record<string, unknown>>
  votarEncuesta(opcionId: string, usuarioId: string): Promise<{ accion: string }>
  listarMiembros(comunidadId: string): Promise<Record<string, unknown>[]>
  expulsarMiembro(comunidadId: string, objetivoId: string, adminId: string, banear?: boolean): Promise<void>
  cambiarRol(comunidadId: string, objetivoId: string, adminId: string, rol: string): Promise<void>
  comentarPublicacion(
    pubId: string,
    usuarioId: string,
    contenido: string
  ): Promise<Record<string, unknown>>
}
