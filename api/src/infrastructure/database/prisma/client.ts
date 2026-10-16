import { AsyncLocalStorage } from 'async_hooks'
import { Prisma, PrismaClient } from '@prisma/client'
import { env } from '../../../config/env'

// Singleton para evitar múltiples conexiones en desarrollo (hot reload)
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

function initPrismaClient(): PrismaClient {
  try {
    return new PrismaClient({
      log: env.NODE_ENV === 'development'
        ? ['query', 'warn', 'error']
        : ['error'],
    })
  } catch (error) {
    if (env.NODE_ENV === 'test') {
      return new Proxy({} as unknown as PrismaClient, {
        get: (_target, prop) => {
          if (prop === '$transaction') return async (cb: any) => (typeof cb === 'function' ? cb({}) : cb)
          return new Proxy({}, { get: () => async () => null })
        },
      })
    }
    throw error
  }
}

export const prisma = globalForPrisma.prisma ?? initPrismaClient()

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}

export const prismaTxStorage = new AsyncLocalStorage<Prisma.TransactionClient>()

export function getPrismaClient(): PrismaClient | Prisma.TransactionClient {
  return prismaTxStorage.getStore() ?? prisma
}
