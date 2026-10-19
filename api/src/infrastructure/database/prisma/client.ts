import { AsyncLocalStorage } from 'async_hooks'
import { Prisma, PrismaClient } from '@prisma/client'
import { env } from '../../../config/env'

// Singleton para evitar múltiples conexiones en desarrollo (hot reload)
const globalForPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development'
      ? ['query', 'warn', 'error']
      : ['error'],
  })

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export const prismaTxStorage = new AsyncLocalStorage<Prisma.TransactionClient>()

export function getPrismaClient(): PrismaClient | Prisma.TransactionClient {
  return prismaTxStorage.getStore() ?? prisma
}
