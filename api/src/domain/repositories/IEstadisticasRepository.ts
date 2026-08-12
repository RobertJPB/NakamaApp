export interface EstadisticasUsuario {
  animesVistos: number;
  totalEnLista: number;
  generosTop: Array<{ genero: string, cantidad: number }>;
  notaMedia: number;
  mejoresPuntuados: any[];
  peoresPuntuados: any[];
}

export interface IEstadisticasRepository {
  obtenerPorUsuarioYAnio(usuarioId: string, periodo?: string): Promise<EstadisticasUsuario>;
}
