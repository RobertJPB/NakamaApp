export interface EstadisticasUsuario {
  totalVistos: number;
  generosFavoritos: Array<{ nombre: string, count: number }>;
  notaMedia: number;
  mejoresPuntuados: any[];
  peoresPuntuados: any[];
}

export interface IEstadisticasRepository {
  obtenerPorUsuarioYAnio(usuarioId: string, anio?: number): Promise<EstadisticasUsuario>;
}
