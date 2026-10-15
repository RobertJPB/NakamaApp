/**
 * Puerto de Dominio: Unit of Work
 * Permite orquestar transacciones atómicas que involucran múltiples repositorios
 * o agregados desde la capa de Aplicación, sin acoplarla a Prisma ni al motor SQL.
 */
export interface IUnitOfWork {
  runInTransaction<T>(work: () => Promise<T>): Promise<T>
}
