export interface IFeedCache {
  get(usuarioId: string): Promise<Record<string, unknown>[] | null>
  set(usuarioId: string, feed: Record<string, unknown>[]): Promise<void>
  invalidate(usuarioId: string): Promise<void>
}
