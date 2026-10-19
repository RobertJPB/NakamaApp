import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PrismaUsuarioRepository } from '../../../infrastructure/repositories/PrismaUsuarioRepository'
import { prisma } from '../../../infrastructure/database/prisma/client'
import { Usuario, Seguidor } from '@prisma/client'
import { mockEntity } from '../../testHelpers'

vi.mock('../../../infrastructure/database/prisma/client', () => ({
  prisma: {
    usuario: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    seguidor: {
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    notificacion: {
      create: vi.fn(),
    },
    usuarioBloqueado: {
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}))

vi.mock('../../../infrastructure/websocket/SocketServer', () => {
  return {
    SocketServer: {
      getInstance: vi.fn().mockReturnValue({
        emitToUser: vi.fn(),
      }),
    },
  }
})

describe('PrismaUsuarioRepository', () => {
  let repository: PrismaUsuarioRepository

  beforeEach(() => {
    vi.clearAllMocks()
    repository = new PrismaUsuarioRepository()
  })

  describe('findById', () => {
    it('debe retornar null si no existe', async () => {
      vi.mocked(prisma.usuario.findUnique).mockResolvedValue(null)

      const result = await repository.findById('123')

      expect(prisma.usuario.findUnique).toHaveBeenCalledWith({ where: { id: '123' } })
      expect(result).toBeNull()
    })

    it('debe mapear y retornar el usuario si existe', async () => {
      const mockRaw = mockEntity<Usuario>({
        id: '123',
        email: 'test@test.com',
        username: 'testuser',
        nombreDisplay: 'Test',
        creadoEn: new Date(),
        actualizadoEn: new Date(),
      })
      vi.mocked(prisma.usuario.findUnique).mockResolvedValue(mockRaw)

      const result = await repository.findById('123')

      expect(result).toBeDefined()
      expect(result?.id).toBe('123')
      expect(result?.username).toBe('testuser')
    })
  })

  describe('toggleSeguir', () => {
    it('debe seguir si no lo sigue', async () => {
      vi.mocked(prisma.seguidor.findUnique).mockResolvedValue(null) // no lo sigue
      vi.mocked(prisma.$transaction).mockResolvedValue(mockEntity([null, null]))
      vi.mocked(prisma.usuario.findUnique).mockResolvedValue(
        mockEntity<Usuario>({ id: 'u2', username: 'u2' })
      ) // target

      const result = await repository.toggleSeguir('u1', 'u2')

      expect(result.accion).toBe('seguido')
    })

    it('debe dejar de seguir si ya lo sigue', async () => {
      vi.mocked(prisma.seguidor.findUnique).mockResolvedValue(
        mockEntity<Seguidor>({
          seguidorId: 'u1',
          seguidoId: 'u2',
        })
      ) // lo sigue
      vi.mocked(prisma.$transaction).mockResolvedValue(mockEntity([null, null]))

      const result = await repository.toggleSeguir('u1', 'u2')

      expect(result.accion).toBe('dejado')
    })
  })
})
