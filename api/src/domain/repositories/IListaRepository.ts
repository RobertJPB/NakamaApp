import { ListaItemDTO } from '../../application/dto/biblioteca/ListaItemDTO'

export interface IListaRepository {
  findByUsuario(usuarioId: string, estado?: string): Promise<ListaItemDTO[]>
  findEntrada(usuarioId: string, animeId: string): Promise<ListaItemDTO | null>
  upsert(data: Partial<ListaItemDTO>): Promise<ListaItemDTO>
  delete(usuarioId: string, animeId: string): Promise<void>
  getStats(usuarioId: string): Promise<Record<string, number>>
  getParaRuleta(usuarioId: string): Promise<ListaItemDTO[]>
  countByAnimeAndState(animeId: string, state: string): Promise<number>
}
