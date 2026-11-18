/**
 * Tests de integración: PrismaUsuarioRepository
 *
 * Se ejecutan solo si TEST_DATABASE_URL está definida.
 * Cubre: create, findById, findByUsername, buscarUsuarios,
 * toggleSeguir, bloqueos, update de perfil, exportarDatos.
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
    await prisma.seguidor
      .deleteMany({
        where: { OR: [{ seguidorId: USER_A_ID }, { seguidorId: USER_B_ID }] },
      })
      .catch(() => {})
    await prisma.usuarioBloqueo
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

  it('update → cambia el bio del usuario', async () => {
    await repo.update(USER_A_ID, { bio: 'Soy un test de integración' })
    const usuario = await repo.findById(USER_A_ID)
    expect(usuario?.bio).toBe('Soy un test de integración')
  })

  // ── Social: seguir / dejar de seguir ────────────────────────────────────

  it('toggleSeguir → crea una relación de seguimiento entre A y B', async () => {
    const { accion } = await repo.toggleSeguir(USER_A_ID, USER_B_ID)
    expect(accion).toBe('seguido')
    const siguiendo = await repo.findSiguiendo(USER_A_ID)
    expect(siguiendo.some((s) => s.seguido?.id === USER_B_ID)).toBe(true)
  })

  it('findSeguidores → A aparece en los seguidores de B cuando A lo sigue', async () => {
    const seguidores = await repo.findSeguidores(USER_B_ID)
    expect(seguidores.some((s) => s.seguidor?.id === USER_A_ID)).toBe(true)
  })

  it('toggleSeguir → la segunda llamada elimina la relación de seguimiento', async () => {
    const { accion } = await repo.toggleSeguir(USER_A_ID, USER_B_ID)
    expect(accion).toBe('dejado')
    const siguiendo = await repo.findSiguiendo(USER_A_ID)
    expect(siguiendo.some((s) => s.seguido?.id === USER_B_ID)).toBe(false)
  })

  // ── Bloqueos ─────────────────────────────────────────────────────────────

  it('bloquearUsuario → getBloqueados incluye al usuario bloqueado', async () => {
    await repo.bloquearUsuario(USER_A_ID, USER_B_ID)
    const bloqueados = await repo.getBloqueados(USER_A_ID)
    expect(bloqueados).toContain(USER_B_ID)
  })

  it('getBloqueados → el bloqueo es bidireccional', async () => {
    const bloqueados = await repo.getBloqueados(USER_B_ID)
    expect(bloqueados).toContain(USER_A_ID)
  })

  it('desbloquearUsuario → elimina el bloqueo', async () => {
    await repo.desbloquearUsuario(USER_A_ID, USER_B_ID)
    const bloqueados = await repo.getBloqueados(USER_A_ID)
    expect(bloqueados).not.toContain(USER_B_ID)
  })

  // ── Exportación de datos ─────────────────────────────────────────────────

  it('exportarDatos → retorna estructura con campos esperados', async () => {
    const datos = await repo.exportarDatos(USER_A_ID)
    expect(datos).toHaveProperty('biblioteca')
    expect(datos).toHaveProperty('resenas')
    expect(datos).toHaveProperty('colecciones')
  })
})
