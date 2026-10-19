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

export interface IBibliotecaRepository {
  obtenerLista(
    targetUserId: string
  ): Promise<{ usuarioId: string; lista: BibliotecaListaItemDTO[] }>
  obtenerColumnas(targetUserId: string): Promise<{ usuarioId: string; columnas: ColumnaDTO[] }>
  guardarColumna(columnaId: string, usuarioId: string): Promise<void>
  quitarColumnaGuardada(columnaId: string, usuarioId: string): Promise<void>
  generarInvite(columnaId: string, usuarioId: string): Promise<string>
  aceptarInvite(columnaId: string, usuarioId: string): Promise<void>
  crearColumna(
    usuarioId: string,
    dto: { nombre: string; descripcion?: string; imagenUrl?: string }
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
