export interface EstadisticasUsuario {
  animesVistos: number;
  totalEnLista: number;
  generosTop: Array<{ genero: string, cantidad: number }>;
  notaMedia: number;
  mejoresPuntuados: any[];
  peoresPuntuados: any[];
  ultimoAnime?: any;
}

export interface IEstadisticasRepository {
  obtenerPorUsuarioYAnio(usuarioId: string, periodo?: string): Promise<EstadisticasUsuario>;
}
