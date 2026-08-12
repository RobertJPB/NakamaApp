export interface IFeedCache {
  get(usuarioId: string): Promise<any[] | null>
  set(usuarioId: string, feed: any[]): Promise<void>
  invalidate(usuarioId: string): Promise<void>
}
