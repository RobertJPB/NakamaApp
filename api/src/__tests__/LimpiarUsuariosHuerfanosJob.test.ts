import { describe, it, expect, vi, beforeEach } from 'vitest'
import { LimpiarUsuariosHuerfanosJob } from '../infrastructure/jobs/LimpiarUsuariosHuerfanosJob'
import { prisma } from '../infrastructure/database/prisma/client'
import { Usuario } from '@prisma/client'
import { mockEntity } from './testHelpers'

vi.mock('../infrastructure/database/prisma/client', () => ({
  prisma: {
    usuario: {
      findMany: vi.fn(),
      delete: vi.fn(),
    },
  },
}))

describe('LimpiarUsuariosHuerfanosJob', () => {
  const mockGetUserById = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(LimpiarUsuariosHuerfanosJob, {
      supabaseAdmin: {
        auth: {
          admin: {
            getUserById: mockGetUserById,
          },
        },
      },
    })
  })

  it('no elimina nada si no se encuentran usuarios en BD', async () => {
    vi.mocked(prisma.usuario.findMany).mockResolvedValue([])
    const count = await LimpiarUsuariosHuerfanosJob.runCleanup()
    expect(count).toBe(0)
    expect(prisma.usuario.delete).not.toHaveBeenCalled()
  })

  it('elimina usuario cuando Auth responde 404 / user_not_found', async () => {
    vi.mocked(prisma.usuario.findMany).mockResolvedValue([
      mockEntity<Usuario>({ id: 'user-huerfano', email: 'huerfano@test.com' }),
    ])

    mockGetUserById.mockResolvedValue({
      data: { user: null },
      error: { status: 404, message: 'User not found' },
    })

    const count = await LimpiarUsuariosHuerfanosJob.runCleanup()
    expect(count).toBe(1)
    expect(prisma.usuario.delete).toHaveBeenCalledWith({ where: { id: 'user-huerfano' } })
  })

  it('NO elimina usuario si Auth responde con error 500 o 429', async () => {
    vi.mocked(prisma.usuario.findMany).mockResolvedValue([
      mockEntity<Usuario>({ id: 'user-real', email: 'real@test.com' }),
    ])

    mockGetUserById.mockResolvedValue({
      data: { user: null },
      error: { status: 500, message: 'Internal Server Error' },
    })

    const count = await LimpiarUsuariosHuerfanosJob.runCleanup()
    expect(count).toBe(0)
    expect(prisma.usuario.delete).not.toHaveBeenCalled()
  })

  it('NO elimina usuario si ocurre un fallo de red o excepción inesperada', async () => {
    vi.mocked(prisma.usuario.findMany).mockResolvedValue([
      mockEntity<Usuario>({ id: 'user-real', email: 'real@test.com' }),
    ])

    mockGetUserById.mockRejectedValue(new Error('Network Timeout'))

    const count = await LimpiarUsuariosHuerfanosJob.runCleanup()
    expect(count).toBe(0)
    expect(prisma.usuario.delete).not.toHaveBeenCalled()
  })

  it('respeta el límite de borrados por corrida (maxDeletions)', async () => {
    vi.mocked(prisma.usuario.findMany).mockResolvedValue([
      mockEntity<Usuario>({ id: 'u1', email: 'u1@test.com' }),
      mockEntity<Usuario>({ id: 'u2', email: 'u2@test.com' }),
      mockEntity<Usuario>({ id: 'u3', email: 'u3@test.com' }),
    ])

    mockGetUserById.mockResolvedValue({
      data: { user: null },
      error: { status: 404, message: 'User not found' },
    })

    const count = await LimpiarUsuariosHuerfanosJob.runCleanup(2)
    expect(count).toBe(2)
    expect(prisma.usuario.delete).toHaveBeenCalledTimes(2)
  })
})
