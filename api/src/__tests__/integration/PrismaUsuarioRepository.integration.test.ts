/**
 * Tests de integración: PrismaUsuarioRepository
 *
 * Se ejecutan solo si TEST_DATABASE_URL está definida.
 * Cubre: create, findById, findByUsername, buscarUsuarios,
 * seguir/dejar de seguir, bloqueos, actualizar perfil, exportarDatos.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../../infrastructure/database/prisma/client'
import { PrismaUsuarioRepository } from '../../infrastructure/repositories/PrismaUsuarioRepository'

const skip = !process.env.TEST_DATABASE_URL

describe.skipIf(skip)('Integración: PrismaUsuarioRepository', () => {
  const repo = new PrismaUsuarioRepository()

  const USER_A_ID = `int_usr_a_${Date.now()}`
  const USER_B_ID = `int_usr_b_${Date.now()}`

  beforeAll(async () => {
    await prisma.usuario.createMany({
      data: [
        {
          id: USER_A_ID,
          email: `${USER_A_ID}@test.nakama`,
          username: `ua_${Date.now()}`,
          nombreDisplay: 'Usuario A Test',
          rol: 'USER',
        },
        {
          id: USER_B_ID,
          email: `${USER_B_ID}@test.nakama`,
          username: `ub_${Date.now()}`,
          nombreDisplay: 'Usuario B Test',
          rol: 'USER',
        },
      ],
    })
  })

  afterAll(async () => {
    // Limpiar relaciones sociales antes de borrar usuarios
    await prisma.seguimiento
      .deleteMany({
        where: { OR: [{ seguidorId: USER_A_ID }, { seguidorId: USER_B_ID }] },
      })
      .catch(() => {})
    await prisma.bloqueo
      .deleteMany({
        where: { OR: [{ bloqueadorId: USER_A_ID }, { bloqueadoId: USER_A_ID }] },
      })
      .catch(() => {})
    await prisma.usuario
      .deleteMany({
        where: { id: { in: [USER_A_ID, USER_B_ID] } },
      })
      .catch(() => {})
  })

  // ── Búsqueda básica ─────────────────────────────────────────────────────

  it('findById → retorna el usuario creado', async () => {
    const usuario = await repo.findById(USER_A_ID)
    expect(usuario).not.toBeNull()
    expect(usuario?.id).toBe(USER_A_ID)
    expect(usuario?.nombreDisplay).toBe('Usuario A Test')
  })

  it('findById → retorna null para id inexistente', async () => {
    const result = await repo.findById('no-existe-999')
    expect(result).toBeNull()
  })

  it('findByUsername → encuentra por nombre de usuario exacto', async () => {
    const raw = await prisma.usuario.findUnique({ where: { id: USER_A_ID } })
    const found = await repo.findByUsername(raw!.username)
    expect(found).not.toBeNull()
    expect(found?.id).toBe(USER_A_ID)
  })

  it('buscarUsuarios → retorna resultados para query parcial', async () => {
    const results = await repo.buscarUsuarios('Usuario A')
    const found = results.some((u) => u.id === USER_A_ID)
    expect(found).toBe(true)
  })

  it('buscarUsuarios → retorna array vacío para query muy corta', async () => {
    const results = await repo.buscarUsuarios('x')
    expect(results).toEqual([])
  })

  // ── Actualización de perfil ──────────────────────────────────────────────

  it('actualizarPerfil → cambia el bio del usuario', async () => {
    await repo.actualizarPerfil(USER_A_ID, { bio: 'Soy un test de integración' })
    const usuario = await repo.findById(USER_A_ID)
    expect(usuario?.bio).toBe('Soy un test de integración')
  })

  // ── Social: seguir / dejar de seguir ────────────────────────────────────

  it('seguir → crea una relación de seguimiento entre A y B', async () => {
    await repo.seguir(USER_A_ID, USER_B_ID)
    const siguiendo = await repo.findSiguiendo(USER_A_ID)
    expect(siguiendo.some((s) => s.seguidoId === USER_B_ID)).toBe(true)
  })

  it('findSeguidores → B aparece en seguidores de sí mismo cuando A lo sigue', async () => {
    const seguidores = await repo.findSeguidores(USER_B_ID)
    expect(seguidores.some((s) => s.seguidorId === USER_A_ID)).toBe(true)
  })

  it('dejarDeSeguir → elimina la relación de seguimiento', async () => {
    await repo.dejarDeSeguir(USER_A_ID, USER_B_ID)
    const siguiendo = await repo.findSiguiendo(USER_A_ID)
    expect(siguiendo.some((s) => s.seguidoId === USER_B_ID)).toBe(false)
  })

  // ── Bloqueos ─────────────────────────────────────────────────────────────

  it('bloquear + estaBloqueado → funciona correctamente', async () => {
    await repo.bloquear(USER_A_ID, USER_B_ID)
    const bloqueado = await repo.estaBloqueado(USER_A_ID, USER_B_ID)
    expect(bloqueado).toBe(true)
  })

  it('getBloqueados → incluye al usuario bloqueado', async () => {
    const bloqueados = await repo.getBloqueados(USER_A_ID)
    expect(bloqueados).toContain(USER_B_ID)
  })

  it('desbloquear → elimina el bloqueo', async () => {
    await repo.desbloquear(USER_A_ID, USER_B_ID)
    const bloqueado = await repo.estaBloqueado(USER_A_ID, USER_B_ID)
    expect(bloqueado).toBe(false)
  })

  // ── Exportación de datos ─────────────────────────────────────────────────

  it('exportarDatos → retorna estructura con campos esperados', async () => {
    const datos = await repo.exportarDatos(USER_A_ID)
    expect(datos).toHaveProperty('biblioteca')
    expect(datos).toHaveProperty('resenas')
    expect(datos).toHaveProperty('listas')
  })
})
