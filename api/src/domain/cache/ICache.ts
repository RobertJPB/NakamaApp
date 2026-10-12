export interface ICache<K = string, V = unknown> {
  get(key: K): V | undefined
  set(key: K, value: V): void
  delete(key: K): void
}
