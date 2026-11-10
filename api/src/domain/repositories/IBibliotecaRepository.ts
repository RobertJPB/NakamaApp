export interface BibliotecaListaItemDTO {
  id: string
  animeId: string
  estados: string[]
  episodiosVistos: number
  esFavorito: boolean
  calificacion?: number
  actualizadoEn: Date
}

export interface ColumnaDTO {
  id: string
  nombre: string
  descripcion?: string
  imagenUrl?: string
  propietarioId: string
  creadoEn: Date
}

export interface PropietarioListaDTO {
  id: string
  username: string
  nombreDisplay: string
  avatarUrl?: string | null
}

/** Lista pública de otro usuario, tal como se muestra en "Listas de la comunidad" */
export interface ListaComunidadDTO {
  id: string
  nombre: string
  descripcion?: string | null
  imagenUrl?: string | null
  propietario: PropietarioListaDTO
  totalAnimes: number
  totalGuardados: number
  portadas: string[]
  guardadaPorMi: boolean
}

export interface AnimeListaPublicaDTO {
  externalId: string
  titulo: string
  imagenUrl?: string | null
  calificacionPromedio: number | null
  anio: number | null
}

export interface ListaPublicaDetalleDTO extends Omit<ListaComunidadDTO, 'portadas'> {
  animes: AnimeListaPublicaDTO[]
}

export interface IBibliotecaRepository {
  obtenerLista(
    targetUserId: string
  ): Promise<{ usuarioId: string; lista: BibliotecaListaItemDTO[] }>
  obtenerColumnas(targetUserId: string): Promise<{ usuarioId: string; columnas: ColumnaDTO[] }>
  guardarColumna(columnaId: string, usuarioId: string): Promise<void>
  listarListasComunidad(viewerId: string | undefined, limite: number): Promise<ListaComunidadDTO[]>
  obtenerListaPublica(
    columnaId: string,
    viewerId: string | undefined
  ): Promise<ListaPublicaDetalleDTO>
  quitarColumnaGuardada(columnaId: string, usuarioId: string): Promise<void>
  generarInvite(columnaId: string, usuarioId: string): Promise<string>
  aceptarInvite(columnaId: string, usuarioId: string): Promise<void>
  crearColumna(
    usuarioId: string,
    dto: { nombre: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }
  ): Promise<ColumnaDTO>
  actualizarColumna(
    columnaId: string,
    usuarioId: string,
    dto: Record<string, unknown>
  ): Promise<ColumnaDTO>
  eliminarColumna(columnaId: string, usuarioId: string): Promise<void>
  verificarColaborador(usuarioId: string, propietarioId: string, estado?: string): Promise<void>
  toggleFavorito(
    animeId: string,
    usuarioId: string
  ): Promise<{ mensaje: string; esFavorito: boolean }>
}
