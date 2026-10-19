import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PrismaResenaRepository } from '../../../infrastructure/repositories/PrismaResenaRepository'
import { prisma } from '../../../infrastructure/database/prisma/client'
import { mockEntity } from '../../testHelpers'

vi.mock('../../../infrastructure/database/prisma/client', () => ({
  prisma: {
    resena: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
    reaccionResena: {
      create: vi.fn(),
      delete: vi.fn(),
    },
    notificacion: {
      create: vi.fn(),
    },
    seguidor: {
      findMany: vi.fn(),
    },
    miembro: {
      findMany: vi.fn(),
    },
    publicacion: {
      findMany: vi.fn(),
    },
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

describe('PrismaResenaRepository', () => {
  let repository: PrismaResenaRepository

  beforeEach(() => {
    vi.clearAllMocks()
    repository = new PrismaResenaRepository()
  })

  describe('findById', () => {
    it('debe retornar null si no existe', async () => {
      vi.mocked(prisma.resena.findUnique).mockResolvedValue(null)

      const result = await repository.findById('id-no-existe')

      expect(prisma.resena.findUnique).toHaveBeenCalledWith({ where: { id: 'id-no-existe' } })
      expect(result).toBeNull()
    })

    it('debe mapear y retornar la resena si existe', async () => {
      const mockRaw = {
        id: '123',
        usuarioId: 'u1',
        animeId: 'a1',
        calificacion: 8,
        contenido: 'Muy bueno',
        contieneSpoiler: false,
        esPublica: true,
        creadoEn: new Date('2026-01-01T00:00:00.000Z'),
        totalLikes: 5,
        totalComentarios: 2,
        usuario: { id: 'u1', username: 'testuser', nombreDisplay: 'Test User' },
        editadoEn: null,
        fechaVisto: null,
        etiquetas: [],
        anime: { id: 'a1', titulo: 'Test Anime' },
      }
      vi.mocked(prisma.resena.findUnique).mockResolvedValue(mockEntity(mockRaw))

      const result = await repository.findById('123')

      expect(prisma.resena.findUnique).toHaveBeenCalledWith({ where: { id: '123' } })
      expect(result).toBeDefined()
      expect(result?.id).toBe('123')
      expect(result?.calificacion).toBe(8)
      expect(result?.contenido).toBe('Muy bueno')
    })
  })

  describe('upsert', () => {
    it('debe llamar a prisma.upsert y mapear el resultado', async () => {
      const mockRaw = {
        id: '123',
        usuarioId: 'u1',
        animeId: 'a1',
        calificacion: 9,
        contenido: 'Excelente',
        contieneSpoiler: true,
        esPublica: false,
        creadoEn: new Date(),
        editadoEn: null,
        fechaVisto: null,
        etiquetas: [],
        totalLikes: 0,
        totalComentarios: 0,
      }
      vi.mocked(prisma.resena.upsert).mockResolvedValue(mockRaw)

      const result = await repository.upsert({
        usuarioId: 'u1',
        animeId: 'a1',
        calificacion: 9,
        contenido: 'Excelente',
        contieneSpoiler: true,
        esPublica: false,
      })

      expect(prisma.resena.upsert).toHaveBeenCalledTimes(1)
      expect(result.id).toBe('123')
      expect(result.calificacion).toBe(9)
      expect(result.contieneSpoiler).toBe(true)
    })
  })

  describe('delete', () => {
    it('debe llamar a deleteMany con id y usuarioId', async () => {
      vi.mocked(prisma.resena.deleteMany).mockResolvedValue({ count: 1 })

      await repository.delete('123', 'u1')

      expect(prisma.resena.deleteMany).toHaveBeenCalledWith({
        where: { id: '123', usuarioId: 'u1' },
      })
    })
  })

  describe('findByUsuarioPublicas', () => {
    it('debe filtrar solo las públicas si el viewer no es el dueño', async () => {
      vi.mocked(prisma.resena.findMany).mockResolvedValue([])

      await repository.findByUsuarioPublicas('u1', 'u2') // viewer 'u2' != 'u1'

      expect(prisma.resena.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { usuarioId: 'u1', esPublica: true },
        })
      )
    })

    it('no debe filtrar por esPublica si el viewer es el dueño', async () => {
      vi.mocked(prisma.resena.findMany).mockResolvedValue([])

      await repository.findByUsuarioPublicas('u1', 'u1') // viewer 'u1' == 'u1'

      expect(prisma.resena.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { usuarioId: 'u1' },
        })
      )
    })
  })
})
