import { Usuario } from '../entities/Usuario'

export type UsuarioPerfilRaw = Usuario & {
  logroDestacado?: unknown
  _count?: { seguidores: number; siguiendo: number; lista: number; resenas: number }
}

export type SeguidorRaw = {
  seguidor?: Usuario
  seguido?: Usuario
}

export type UsuarioSugerido = Pick<
  Usuario,
  'id' | 'username' | 'nombreDisplay' | 'avatarUrl' | 'marcoUrl' | 'bio'
>

export type UsuarioBloqueadoResumen = Pick<
  Usuario,
  'id' | 'username' | 'nombreDisplay' | 'avatarUrl'
>

// ─── Interfaces Segregadas (ISP) ──────────────────────────────────────────

export interface IUsuarioCrudRepository {
  findById(id: string): Promise<Usuario | null>
  findByUsername(username: string): Promise<Usuario | null>
  findByStripeCustomerId(customerId: string): Promise<Usuario | null>
  create(data: Partial<Usuario>): Promise<Usuario>
  update(id: string, data: Partial<Usuario>): Promise<Usuario>
  delete(id: string): Promise<void>
  buscarUsuarios(q: string): Promise<Partial<Usuario>[]>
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
  ): Promise<{ publicaciones: Record<string, unknown>[]; resenas: Record<string, unknown>[] }>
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
