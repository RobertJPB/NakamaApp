import { Resena, ResenaFeedDTO } from '../entities/Resena'

export interface IResenaRepository {
  findById(id: string): Promise<Resena | null>
  findByUsuarioYAnime(usuarioId: string, animeId: string): Promise<Resena | null>
  findByAnime(animeId: string, page: number, limit: number): Promise<ResenaFeedDTO[]>
  findByUsuario(usuarioId: string, page: number, limit: number): Promise<Resena[]>
  create(data: Partial<Resena>): Promise<Resena>
  upsert(data: Partial<Resena>): Promise<Resena>
  delete(id: string, usuarioId: string): Promise<void>
  toggleLike(usuarioId: string, resenaId: string): Promise<{ accion: 'liked' | 'unliked' }>
  findFeedByUsuario(
    usuarioId: string,
    cursor: string | null,
    limit: number,
    blockedIds?: string[]
  ): Promise<Record<string, unknown>[]>

  findRecientes(limit: number): Promise<ResenaFeedDTO[]>
  buscar(q: string): Promise<ResenaFeedDTO[]>
  findByAnimePaginado(
    animeId: string,
    page: number,
    limit: number
  ): Promise<{ animeId: string; page: number; limit: number; resenas: ResenaFeedDTO[] }>
  findByUsuarioPublicas(
    usuarioId: string,
    viewerId?: string
  ): Promise<{ usuarioId: string; resenas: ResenaFeedDTO[] }>
}
