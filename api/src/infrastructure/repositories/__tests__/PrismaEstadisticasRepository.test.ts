import { describe, it, expect, vi, beforeEach } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { PrismaEstadisticasRepository } from '../PrismaEstadisticasRepository'

vi.mock('@prisma/client', () => {
  const mPrismaClient = {
    listaUsuario: {
      count: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    resena: {
      findMany: vi.fn(),
      aggregate: vi.fn(),
    },
    anime: {
      findMany: vi.fn(),
    },
  }
  return { PrismaClient: vi.fn(() => mPrismaClient) }
})

describe('PrismaEstadisticasRepository', () => {
  let prisma: PrismaClient
  let repo: PrismaEstadisticasRepository

  beforeEach(() => {
    prisma = new PrismaClient()
    repo = new PrismaEstadisticasRepository(prisma)
    vi.clearAllMocks()
  })

  it('debe obtener las estadísticas usando los animes de la lista para los géneros top', async () => {
    // Mock counts
    ;(prisma.listaUsuario.count as ReturnType<typeof vi.fn>).mockResolvedValueOnce(10) // animesVistos
    ;(prisma.listaUsuario.count as ReturnType<typeof vi.fn>).mockResolvedValueOnce(15) // totalEnLista

    // Mock listas (Branch 1: User has lists)
    ;(prisma.listaUsuario.findMany as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce([]) // animesVistosList
      .mockResolvedValueOnce([]) // guardadosList
      .mockResolvedValueOnce([
        { animeId: 'anime-1' },
        { animeId: 'anime-2' }
      ])

    // Mock animesConGeneros
    ;(prisma.anime.findMany as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: 'anime-1',
        generos: [{ genero: { nombre: 'Action' } }, { genero: { nombre: 'Adventure' } }]
      },
      {
        id: 'anime-2',
        generos: [{ genero: { nombre: 'Action' } }]
      }
    ])

    // Mock mejores y peores puntuados
    ;(prisma.resena.findMany as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce([{ calificacion: 10, anime: { titulo: 'Best Anime' } }]) // mejoresPuntuados
      .mockResolvedValueOnce([{ calificacion: 2, anime: { titulo: 'Worst Anime' } }]) // peoresPuntuados

    // Mock aggregate notaMedia
    ;(prisma.resena.aggregate as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ _avg: { calificacion: 8.5 } })

    const result = await repo.obtenerPorUsuarioYAnio('user-1')

    expect(result.animesVistos).toBe(10)
    expect(result.totalEnLista).toBe(15)
    // Action (2), Adventure (1)
    expect(result.generosTop).toEqual([
      { genero: 'Action', cantidad: 2 },
      { genero: 'Adventure', cantidad: 1 }
    ])
    expect(result.notaMedia).toBe(8.5)
    
    // El fallback a reseñas NO debe ser llamado porque listas devolvió elementos
    expect(prisma.resena.findMany).toHaveBeenCalledTimes(2) // solo mejores y peores
  })

  it('debe hacer fallback a las reseñas si la lista de usuario está vacía para calcular los géneros top', async () => {
    // Mock counts
    ;(prisma.listaUsuario.count as ReturnType<typeof vi.fn>).mockResolvedValue(0)

    // Mock listas (Branch 2: Lista vacía)
    ;(prisma.listaUsuario.findMany as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce([]) // animesVistosList
      .mockResolvedValueOnce([]) // guardadosList
      .mockResolvedValueOnce([]) // listas

    // Mock fallback reseñas para géneros
    ;(prisma.resena.findMany as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      { animeId: 'anime-3' }
    ])

    // Mock animesConGeneros
    ;(prisma.anime.findMany as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: 'anime-3',
        generos: [{ genero: { nombre: 'Comedy' } }]
      }
    ])

    // Mock mejores y peores puntuados
    ;(prisma.resena.findMany as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])

    // Mock aggregate notaMedia
    ;(prisma.resena.aggregate as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ _avg: { calificacion: null } })

    const result = await repo.obtenerPorUsuarioYAnio('user-2', '2026')

    expect(result.generosTop).toEqual([
      { genero: 'Comedy', cantidad: 1 }
    ])

    // findMany en reseña debió llamarse 3 veces:
    // 1 para fallback de géneros, 1 para mejores, 1 para peores
    expect(prisma.resena.findMany).toHaveBeenCalledTimes(3)
  })
})
