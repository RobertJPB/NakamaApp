export interface AnimeEstadisticaDTO {
  id: string
  titulo: string
  imagenUrl?: string | null
  externalId?: string
  calificacion?: number
  vecesVisto?: number
  progreso?: number
}

export interface EstadisticasUsuario {
  animesVistos: number
  animesVistosList?: AnimeEstadisticaDTO[]
  totalEnLista: number
  guardadosList?: AnimeEstadisticaDTO[]
  generosTop: Array<{ genero: string; cantidad: number }>
  notaMedia: number
  mejoresPuntuados: AnimeEstadisticaDTO[]
  peoresPuntuados: AnimeEstadisticaDTO[]
  ultimoAnime?: AnimeEstadisticaDTO | null
}

export interface IEstadisticasRepository {
  obtenerPorUsuarioYAnio(usuarioId: string, periodo?: string): Promise<EstadisticasUsuario>
}
