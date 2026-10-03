import { describe, it, expect, vi, beforeEach } from 'vitest'
import { LimpiarUsuariosHuerfanosJob } from '../presentation/jobs/LimpiarUsuariosHuerfanosJob'
import { prisma } from '../infrastructure/database/prisma/client'

vi.mock('../infrastructure/database/prisma/client', () => ({
  prisma: {
    usuario: {
      findMany: vi.fn(),
      delete: vi.fn(),
    },
  },
}))

describe('LimpiarUsuariosHuerfanosJob', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('no elimina nada si no se pueden consultar usuarios', async () => {
    vi.mocked(prisma.usuario.findMany).mockResolvedValue([])
    const count = await LimpiarUsuariosHuerfanosJob.runCleanup()
    expect(count).toBe(0)
    expect(prisma.usuario.delete).not.toHaveBeenCalled()
  })
})
