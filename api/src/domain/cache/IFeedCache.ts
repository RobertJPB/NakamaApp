export interface IFeedCache {
  get(usuarioId: string): Promise<Record<string, any>[] | null>
  set(usuarioId: string, feed: Record<string, any>[]): Promise<void>
  invalidate(usuarioId: string): Promise<void>
}
