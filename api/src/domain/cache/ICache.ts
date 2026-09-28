export interface ICache<K = string, V = any> {
  get(key: K): V | undefined;
  set(key: K, value: V): void;
  delete(key: K): void;
}
