import { Prisma } from '@prisma/client'
import { IUnitOfWork } from '../../domain/repositories/IUnitOfWork'
import { prisma, prismaTxStorage } from './prisma/client'

export class PrismaUnitOfWork implements IUnitOfWork {
  async runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    // Si ya estamos dentro de una transacción activa, reusamos el contexto existente
    if (prismaTxStorage.getStore()) {
      return work()
    }

    return prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        return prismaTxStorage.run(tx, work)
      },
      {
        maxWait: 10000,
        timeout: 15000,
      }
    )
  }
}

export const unitOfWork = new PrismaUnitOfWork()
