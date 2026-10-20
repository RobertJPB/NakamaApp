/**
 * Tests de integración: PrismaResenaRepository
 *
 * Se ejecutan solo si TEST_DATABASE_URL está definida.
 * Cubre el ciclo de vida completo de una reseña: crear, buscar, like, toggle, eliminar.
 *
 * Pre-requisito: la BD debe tener un anime con externalId 'int-test-anime-001'
 * (creado/compartido con los tests de PrismaListaRepository).
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../../infrastructure/database/prisma/client'
import { PrismaResenaRepository } from '../../infrastructure/repositories/PrismaResenaRepository'

const skip = !process.env.TEST_DATABASE_URL

describe.skipIf(skip)('Integración: PrismaResenaRepository', () => {
  const repo = new PrismaResenaRepository()

  const USUARIO_ID = `int_test_resena_${Date.now()}`
  let ANIME_ID: string
  let RESENA_ID: string

  beforeAll(async () => {
    // Crear usuario de prueba
    await prisma.usuario.create({
      data: {
        id: USUARIO_ID,
        email: `${USUARIO_ID}@test.nakama`,
        username: USUARIO_ID.slice(0, 30),
        nombreDisplay: 'Test Resena Usuario',
        rol: 'USER',
      },
    })

    // Obtener anime de integración
    const anime = await prisma.anime.upsert({
      where: { externalId: 'int-test-anime-001' },
      update: {},
      create: {
        externalId: 'int-test-anime-001',
        titulo: 'Anime de Integración Test',
        calificacionPromedio: 8.5,
        totalResenas: 0,
        totalEnListas: 0,
      },
    })
    ANIME_ID = anime.id
  })

  afterAll(async () => {
    // Las reacciones se eliminan en cascada con la reseña
    await prisma.resena.deleteMany({ where: { usuarioId: USUARIO_ID } })
    await prisma.usuario.delete({ where: { id: USUARIO_ID } }).catch(() => {})
  })

  // ── findByUsuarioYAnime (antes de crear) ─────────────────────────────────

  it('findByUsuarioYAnime → retorna null si no existe reseña', async () => {
    const resena = await repo.findByUsuarioYAnime(USUARIO_ID, ANIME_ID)
    expect(resena).toBeNull()
  })

  // ── create ───────────────────────────────────────────────────────────────

  it('create → crea una reseña correctamente', async () => {
    const resena = await repo.create({
      usuarioId: USUARIO_ID,
      animeId: ANIME_ID,
      calificacion: 8,
      contenido: 'Una reseña de integración muy completa con más de 10 caracteres.',
      contieneSpoiler: false,
      esPublica: true,
      etiquetas: ['acción', 'drama'],
    })

    expect(resena.id).toBeDefined()
    expect(resena.calificacion).toBe(8)
    expect(resena.etiquetas).toContain('acción')
    RESENA_ID = resena.id
  })

  // ── findById ─────────────────────────────────────────────────────────────

  it('findById → encuentra la reseña por ID', async () => {
    const resena = await repo.findById(RESENA_ID)
    expect(resena).not.toBeNull()
    expect(resena?.usuarioId).toBe(USUARIO_ID)
  })

  // ── findByUsuarioYAnime (tras crear) ─────────────────────────────────────

  it('findByUsuarioYAnime → retorna la reseña tras crearla', async () => {
    const resena = await repo.findByUsuarioYAnime(USUARIO_ID, ANIME_ID)
    expect(resena).not.toBeNull()
    expect(resena?.calificacion).toBe(8)
  })

  // ── findByUsuario ────────────────────────────────────────────────────────

  it('findByUsuario → lista las reseñas del usuario', async () => {
    const resenas = await repo.findByUsuario(USUARIO_ID, 1, 10)
    expect(resenas.length).toBeGreaterThanOrEqual(1)
    expect(resenas[0].usuarioId).toBe(USUARIO_ID)
  })

  // ── findByAnime ──────────────────────────────────────────────────────────

  it('findByAnime → incluye la reseña pública en los resultados del anime', async () => {
    const resenas = await repo.findByAnime(ANIME_ID, 1, 10)
    const miResena = resenas.find((r) => r.id === RESENA_ID)
    expect(miResena).toBeDefined()
  })

  // ── upsert (actualizar) ──────────────────────────────────────────────────

  it('upsert → actualiza la reseña existente (idempotente)', async () => {
    const actualizada = await repo.upsert({
      usuarioId: USUARIO_ID,
      animeId: ANIME_ID,
      calificacion: 9,
      contenido: 'Contenido actualizado en el test de integración.',
      contieneSpoiler: true,
      esPublica: true,
      etiquetas: ['drama'],
    })

    expect(actualizada.calificacion).toBe(9)
    expect(actualizada.contieneSpoiler).toBe(true)
  })

  // ── toggleLike ───────────────────────────────────────────────────────────

  it('toggleLike → primer like incrementa el contador', async () => {
    const LIKER_ID = `int_test_liker_${Date.now()}`
    await prisma.usuario.create({
      data: {
        id: LIKER_ID,
        email: `${LIKER_ID}@test.nakama`,
        username: LIKER_ID.slice(0, 30),
        nombreDisplay: 'Liker Test',
        rol: 'USER',
      },
    })

    try {
      const resultado = await repo.toggleLike(LIKER_ID, RESENA_ID)
      expect(resultado.accion).toBe('liked')

      const resena = await prisma.resena.findUnique({ where: { id: RESENA_ID } })
      expect(resena?.totalLikes).toBeGreaterThanOrEqual(1)
    } finally {
      await prisma.reaccionResena
        .deleteMany({ where: { usuarioId: LIKER_ID, resenaId: RESENA_ID } })
        .catch(() => {})
      await prisma.usuario.delete({ where: { id: LIKER_ID } }).catch(() => {})
    }
  })

  it('toggleLike del mismo usuario es idempotente (like entonces unlike)', async () => {
    const LIKER_ID = `int_test_liker2_${Date.now()}`
    await prisma.usuario.create({
      data: {
        id: LIKER_ID,
        email: `${LIKER_ID}@test.nakama`,
        username: LIKER_ID.slice(0, 30),
        nombreDisplay: 'Liker2 Test',
        rol: 'USER',
      },
    })

    try {
      const like1 = await repo.toggleLike(LIKER_ID, RESENA_ID)
      expect(like1.accion).toBe('liked')

      const like2 = await repo.toggleLike(LIKER_ID, RESENA_ID)
      expect(like2.accion).toBe('unliked')
    } finally {
      await prisma.reaccionResena
        .deleteMany({ where: { usuarioId: LIKER_ID, resenaId: RESENA_ID } })
        .catch(() => {})
      await prisma.usuario.delete({ where: { id: LIKER_ID } }).catch(() => {})
    }
  })

  // ── delete ───────────────────────────────────────────────────────────────

  it('delete → elimina la reseña y ya no se puede encontrar', async () => {
    await repo.delete(RESENA_ID, USUARIO_ID)
    const resena = await repo.findById(RESENA_ID)
    expect(resena).toBeNull()
  })
})
