export interface RankingGlobalItem {
  externalId: string
  titulo: string
  imagenUrl: string
  tipo: string
  anio?: number
  calificacionPromedio: number
}

export interface IRankingRepository {
  getRankingGlobal(limit?: number): Promise<RankingGlobalItem[]>
}
