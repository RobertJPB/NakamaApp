export interface EntradaListaManga {
  id: string
  usuarioId: string
  mangaId: string
  estados: string[]
  capitulosLeidos: number
  esFavorito: boolean
  esPrivada: boolean
  notasPrivadas?: string
  actualizadoEn: Date
  manga?: any // Relación con el catálogo de manga
}

export interface IListaMangaRepository {
  findByUsuario(usuarioId: string, estado?: string): Promise<EntradaListaManga[]>
  findEntrada(usuarioId: string, mangaId: string): Promise<EntradaListaManga | null>
  upsert(data: Partial<EntradaListaManga>): Promise<EntradaListaManga>
  delete(usuarioId: string, mangaId: string): Promise<void>
  getStats(usuarioId: string): Promise<Record<string, number>>
}
