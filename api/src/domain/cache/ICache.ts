export interface ICache<K = string, V = unknown> {
  get(key: K): Promise<V | undefined> | (V | undefined)
  set(key: K, value: V): Promise<void> | void
  delete(key: K): Promise<void> | void
}
