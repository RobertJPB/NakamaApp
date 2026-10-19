import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PrismaUnitOfWork } from '../../infrastructure/database/PrismaUnitOfWork'
import { prisma, prismaTxStorage } from '../../infrastructure/database/prisma/client'

vi.mock('../../infrastructure/database/prisma/client', async () => {
  const { AsyncLocalStorage } = await import('node:async_hooks')
  const storage = new AsyncLocalStorage()
  return {
    prisma: {
      $transaction: vi.fn(),
    },
    prismaTxStorage: storage,
    getPrismaClient: () => storage.getStore() ?? null,
  }
})

describe('PrismaUnitOfWork', () => {
  let uow: PrismaUnitOfWork

  beforeEach(() => {
    vi.clearAllMocks()
    uow = new PrismaUnitOfWork()
  })

  it('ejecuta la función dentro de una transacción Prisma cuando no hay una activa', async () => {
    const mockTx = { usuario: {}, suscripcion: {} }
    vi.mocked(prisma.$transaction as (callback: (tx: unknown) => Promise<unknown>) => Promise<unknown>).mockImplementation(async (callback) => {
      return prismaTxStorage.run(mockTx as never, () => callback(mockTx))
    })

    let capturedStore: unknown = null
    const result = await uow.runInTransaction(async () => {
      capturedStore = prismaTxStorage.getStore()
      return 'ok-transaction'
    })

    expect(result).toBe('ok-transaction')
    expect(prisma.$transaction).toHaveBeenCalled()
    expect(capturedStore).toBe(mockTx)
  })

  it('reutiliza la transacción activa si ya se encuentra dentro de una', async () => {
    const existingTx = { existing: true }

    await prismaTxStorage.run(existingTx as never, async () => {
      const result = await uow.runInTransaction(async () => {
        expect(prisma.$transaction).not.toHaveBeenCalled()
        return 'nested-ok'
      })
      expect(result).toBe('nested-ok')
    })
  })
})
