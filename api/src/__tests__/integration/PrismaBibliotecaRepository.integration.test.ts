/**
 * Tests de integración: PrismaBibliotecaRepository (Listas Colaborativas)
 *
 * Se ejecutan solo si TEST_DATABASE_URL está definida.
 * Cubre el flujo completo de listas colaborativas:
 * crear columna → generar invite → aceptar invite → verificar colaborador
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../../infrastructure/database/prisma/client'
import { PrismaBibliotecaRepository } from '../../infrastructure/repositories/PrismaBibliotecaRepository'

const skip = !process.env.TEST_DATABASE_URL

describe.skipIf(skip)('Integración: PrismaBibliotecaRepository (Listas Colaborativas)', () => {
  const repo = new PrismaBibliotecaRepository()

  const PROPIETARIO_ID = `int_bibl_prop_${Date.now()}`
  const COLABORADOR_ID = `int_bibl_colab_${Date.now()}`
  let COLUMNA_ID: string

  beforeAll(async () => {
    // Crear propietario y colaborador de prueba
    await prisma.usuario.createMany({
      data: [
        {
          id: PROPIETARIO_ID,
          email: `${PROPIETARIO_ID}@test.nakama`,
          username: PROPIETARIO_ID.slice(0, 30),
          nombreDisplay: 'Propietario Test',
          rol: 'USER',
        },
        {
          id: COLABORADOR_ID,
          email: `${COLABORADOR_ID}@test.nakama`,
          username: COLABORADOR_ID.slice(0, 30),
          nombreDisplay: 'Colaborador Test',
          rol: 'USER',
        },
      ],
    })
  })

  afterAll(async () => {
    await prisma.colaboradorLista.deleteMany({
      where: { columna: { usuarioId: PROPIETARIO_ID } },
    })
    await prisma.columnaKanban.deleteMany({ where: { usuarioId: PROPIETARIO_ID } })
    await prisma.usuario.deleteMany({
      where: { id: { in: [PROPIETARIO_ID, COLABORADOR_ID] } },
    }).catch(() => {})
  })

  // ── obtenerColumnas → columnas por defecto ──────────────────────────────

  it('obtenerColumnas → crea las 4 columnas por defecto si el usuario no tiene ninguna', async () => {
    const { columnas } = await repo.obtenerColumnas(PROPIETARIO_ID)
    expect(columnas.length).toBe(4)
    const nombres = columnas.map((c) => c.nombre)
    expect(nombres).toContain('Me gusta')
    expect(nombres).toContain('Por ver')
    expect(nombres).toContain('Viendo')
    expect(nombres).toContain('Terminado')
  })

  // ── crearColumna ─────────────────────────────────────────────────────────

  it('crearColumna → crea una columna personalizada para el propietario', async () => {
    const columna = await repo.crearColumna(PROPIETARIO_ID, {
      nombre: 'Maratones Pendientes',
      descripcion: 'Para ver de un tirón',
    })

    expect(columna.id).toBeDefined()
    expect(columna.nombre).toBe('Maratones Pendientes')
    expect(columna.propietarioId).toBe(PROPIETARIO_ID)
    COLUMNA_ID = columna.id
  })

  // ── generarInvite ─────────────────────────────────────────────────────────

  it('generarInvite → genera una URL de invitación válida para el propietario', async () => {
    const url = await repo.generarInvite(COLUMNA_ID, PROPIETARIO_ID)
    expect(url).toContain(COLUMNA_ID)
    expect(url).toMatch(/^https?:\/\//)
  })

  it('generarInvite → lanza DomainError si la columna no pertenece al usuario', async () => {
    await expect(repo.generarInvite(COLUMNA_ID, COLABORADOR_ID)).rejects.toThrow()
  })

  // ── aceptarInvite ──────────────────────────────────────────────────────────

  it('aceptarInvite → el colaborador acepta y queda registrado', async () => {
    await expect(repo.aceptarInvite(COLUMNA_ID, COLABORADOR_ID)).resolves.not.toThrow()

    const colab = await prisma.colaboradorLista.findUnique({
      where: {
        columnaId_usuarioId: { columnaId: COLUMNA_ID, usuarioId: COLABORADOR_ID },
      },
    })
    expect(colab).not.toBeNull()
  })

  it('aceptarInvite → es idempotente (segunda aceptación no duplica)', async () => {
    await expect(repo.aceptarInvite(COLUMNA_ID, COLABORADOR_ID)).resolves.not.toThrow()

    const count = await prisma.colaboradorLista.count({
      where: { columnaId: COLUMNA_ID, usuarioId: COLABORADOR_ID },
    })
    expect(count).toBe(1)
  })

  it('aceptarInvite → lanza DomainError si el propietario intenta colaborar en su propia lista', async () => {
    await expect(repo.aceptarInvite(COLUMNA_ID, PROPIETARIO_ID)).rejects.toThrow()
  })

  // ── verificarColaborador ──────────────────────────────────────────────────

  it('verificarColaborador → no lanza si el usuario es colaborador', async () => {
    await expect(
      repo.verificarColaborador(COLABORADOR_ID, PROPIETARIO_ID)
    ).resolves.not.toThrow()
  })

  it('verificarColaborador → lanza DomainError si el usuario NO es colaborador', async () => {
    const TERCERO_ID = `int_tercero_${Date.now()}`
    await prisma.usuario.create({
      data: {
        id: TERCERO_ID,
        email: `${TERCERO_ID}@test.nakama`,
        username: TERCERO_ID.slice(0, 30),
        nombreDisplay: 'Tercero',
        rol: 'USER',
      },
    })

    try {
      await expect(
        repo.verificarColaborador(TERCERO_ID, PROPIETARIO_ID)
      ).rejects.toThrow()
    } finally {
      await prisma.usuario.delete({ where: { id: TERCERO_ID } }).catch(() => {})
    }
  })

  // ── obtenerColumnas del colaborador incluye la lista compartida ──────────

  it('obtenerColumnas del colaborador → incluye la columna colaborativa', async () => {
    const { columnas } = await repo.obtenerColumnas(COLABORADOR_ID)
    const colColab = columnas.find((c) => c.id === COLUMNA_ID)
    expect(colColab).toBeDefined()
  })

  // ── actualizarColumna ────────────────────────────────────────────────────

  it('actualizarColumna → el propietario puede cambiar el nombre', async () => {
    const actualizada = await repo.actualizarColumna(COLUMNA_ID, PROPIETARIO_ID, {
      nombre: 'Maratones Actualizadas',
    })
    expect(actualizada.nombre).toBe('Maratones Actualizadas')
  })

  it('actualizarColumna → lanza DomainError si el colaborador intenta modificarla', async () => {
    await expect(
      repo.actualizarColumna(COLUMNA_ID, COLABORADOR_ID, { nombre: 'Hackeada' })
    ).rejects.toThrow()
  })

  // ── eliminarColumna ───────────────────────────────────────────────────────

  it('eliminarColumna → el propietario puede eliminar su columna', async () => {
    await expect(repo.eliminarColumna(COLUMNA_ID, PROPIETARIO_ID)).resolves.not.toThrow()

    const columna = await prisma.columnaKanban.findUnique({ where: { id: COLUMNA_ID } })
    expect(columna).toBeNull()
  })
})
