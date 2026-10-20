/**
 * Tests de integración: PrismaListaRepository
 *
 * Estos tests se ejecutan SOLO si la variable de entorno TEST_DATABASE_URL
 * está definida (base de datos real). En CI sin BD, se omiten automáticamente.
 *
 * Ejecución local:
 *   TEST_DATABASE_URL=postgresql://... pnpm test:integration
 *
 * La base debe tener un anime de prueba insertado con externalId='int-test-anime-001'.
 * Si no existe, se crea en beforeAll y se elimina en afterAll.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../../infrastructure/database/prisma/client'
import { PrismaListaRepository } from '../../infrastructure/repositories/PrismaListaRepository'

const skip = !process.env.TEST_DATABASE_URL

describe.skipIf(skip)('Integración: PrismaListaRepository', () => {
  const repo = new PrismaListaRepository()

  const USUARIO_ID = `int_test_lista_${Date.now()}`
  let ANIME_ID: string

  beforeAll(async () => {
    // Crear usuario de prueba
    await prisma.usuario.create({
      data: {
        id: USUARIO_ID,
        email: `${USUARIO_ID}@test.nakama`,
        username: USUARIO_ID.slice(0, 30),
        nombreDisplay: 'Test Lista Usuario',
        rol: 'USER',
      },
    })

    // Crear o reusar anime de prueba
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
    // Limpieza en orden (FK: lista → usuario)
    await prisma.listaUsuario.deleteMany({ where: { usuarioId: USUARIO_ID } })
    await prisma.usuario.delete({ where: { id: USUARIO_ID } }).catch(() => {})
  })

  // ── findEntrada ──────────────────────────────────────────────────────────

  it('findEntrada → retorna null si el anime no está en la lista', async () => {
    const entrada = await repo.findEntrada(USUARIO_ID, ANIME_ID)
    expect(entrada).toBeNull()
  })

  // ── upsert (crear) ───────────────────────────────────────────────────────

  it('upsert → crea una entrada nueva con el estado indicado', async () => {
    const entrada = await repo.upsert({
      usuarioId: USUARIO_ID,
      animeId: ANIME_ID,
      estados: ['Viendo'],
      episodiosVistos: 3,
      esFavorito: false,
      esPrivada: false,
    })

    expect(entrada.usuarioId).toBe(USUARIO_ID)
    expect(entrada.animeId).toBe(ANIME_ID)
    expect(entrada.estados).toContain('Viendo')
    expect(entrada.episodiosVistos).toBe(3)
  })

  // ── findEntrada (tras upsert) ────────────────────────────────────────────

  it('findEntrada → retorna la entrada después de crearla', async () => {
    const entrada = await repo.findEntrada(USUARIO_ID, ANIME_ID)
    expect(entrada).not.toBeNull()
    expect(entrada?.estados).toContain('Viendo')
  })

  // ── upsert (actualizar) ──────────────────────────────────────────────────

  it('upsert → actualiza una entrada existente (idempotente)', async () => {
    const actualizada = await repo.upsert({
      usuarioId: USUARIO_ID,
      animeId: ANIME_ID,
      estados: ['Viendo', 'Favorito'],
      episodiosVistos: 7,
      esFavorito: true,
      esPrivada: false,
    })

    expect(actualizada.estados).toContain('Favorito')
    expect(actualizada.episodiosVistos).toBe(7)
    expect(actualizada.esFavorito).toBe(true)
  })

  // ── findByUsuario ────────────────────────────────────────────────────────

  it('findByUsuario → devuelve la lista del usuario con filtro de estado', async () => {
    const lista = await repo.findByUsuario(USUARIO_ID, 'Viendo')
    expect(lista.length).toBeGreaterThanOrEqual(1)
    expect(lista.every((e) => e.estados.includes('Viendo'))).toBe(true)
  })

  it('findByUsuario → devuelve lista vacía con estado que no tiene', async () => {
    const lista = await repo.findByUsuario(USUARIO_ID, 'Completado')
    expect(lista.length).toBe(0)
  })

  // ── getStats ─────────────────────────────────────────────────────────────

  it('getStats → devuelve conteo de estados del usuario', async () => {
    const stats = await repo.getStats(USUARIO_ID)
    expect(stats['Viendo']).toBeGreaterThanOrEqual(1)
  })

  // ── countByAnimeAndState ─────────────────────────────────────────────────

  it('countByAnimeAndState → cuenta entradas del anime en ese estado', async () => {
    const count = await repo.countByAnimeAndState(ANIME_ID, 'Viendo')
    expect(count).toBeGreaterThanOrEqual(1)
  })

  // ── delete ───────────────────────────────────────────────────────────────

  it('delete → elimina la entrada correctamente', async () => {
    await repo.delete(USUARIO_ID, ANIME_ID)
    const entrada = await repo.findEntrada(USUARIO_ID, ANIME_ID)
    expect(entrada).toBeNull()
  })

  // ── upsert de seguridad: un usuario no puede pisar la lista de otro ──────

  it('upsert → dos usuarios distintos tienen entradas independientes', async () => {
    const OTRO_USUARIO = `int_test_lista2_${Date.now()}`
    await prisma.usuario.create({
      data: {
        id: OTRO_USUARIO,
        email: `${OTRO_USUARIO}@test.nakama`,
        username: OTRO_USUARIO.slice(0, 30),
        nombreDisplay: 'Test 2',
        rol: 'USER',
      },
    })

    try {
      await repo.upsert({
        usuarioId: USUARIO_ID,
        animeId: ANIME_ID,
        estados: ['Por ver'],
        episodiosVistos: 0,
        esFavorito: false,
        esPrivada: false,
      })
      await repo.upsert({
        usuarioId: OTRO_USUARIO,
        animeId: ANIME_ID,
        estados: ['Completado'],
        episodiosVistos: 12,
        esFavorito: false,
        esPrivada: false,
      })

      const e1 = await repo.findEntrada(USUARIO_ID, ANIME_ID)
      const e2 = await repo.findEntrada(OTRO_USUARIO, ANIME_ID)

      expect(e1?.estados).toContain('Por ver')
      expect(e2?.estados).toContain('Completado')
      expect(e1?.estados).not.toContain('Completado')
    } finally {
      await prisma.listaUsuario.deleteMany({ where: { usuarioId: OTRO_USUARIO } })
      await prisma.usuario.delete({ where: { id: OTRO_USUARIO } }).catch(() => {})
    }
  })
})
