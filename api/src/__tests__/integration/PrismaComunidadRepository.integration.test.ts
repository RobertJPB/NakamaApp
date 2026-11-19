/**
 * Tests de integración: publicar en una comunidad (PrismaComunidadRepository.crearPublicacion)
 *
 * Se ejecutan solo si TEST_DATABASE_URL está definida.
 * Usa exactamente el payload que envía el formulario de la comunidad (NuevaPublicacion).
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../../infrastructure/database/prisma/client'
import { PrismaComunidadRepository } from '../../infrastructure/repositories/PrismaComunidadRepository'

const skip = !process.env.TEST_DATABASE_URL

describe.skipIf(skip)('Integración: publicar en una comunidad', () => {
  const repo = new PrismaComunidadRepository()
  const USER_ID = `int_com_usr_${Date.now()}`
  let comunidadId = ''

  beforeAll(async () => {
    await prisma.usuario.create({
      data: {
        id: USER_ID,
        email: `${USER_ID}@test.nakama`,
        username: `uc_${Date.now()}`,
        nombreDisplay: 'Usuario Comunidad',
        rol: 'USER',
      },
    })
    const c = await prisma.comunidad.create({
      data: { nombre: `int_com_${Date.now()}`, tipo: 'anime', creadoPor: USER_ID },
    })
    comunidadId = c.id
    await prisma.miembro.create({ data: { usuarioId: USER_ID, comunidadId, rol: 'admin' } })
  })

  afterAll(async () => {
    await prisma.comunidad.deleteMany({ where: { id: comunidadId } }).catch(() => {})
    await prisma.usuario.deleteMany({ where: { id: USER_ID } }).catch(() => {})
  })

  it('publica un debate con sección (se guarda como tema) y sin opciones', async () => {
    const pub = await repo.crearPublicacion({
      comunidadId,
      usuarioId: USER_ID,
      tipo: 'texto',
      seccion: 'Teoría',
      titulo: '',
      contenido: 'Mi teoría sobre el final',
      imagenUrl: undefined,
      opciones: [],
    })
    expect(pub.contenido).toBe('Mi teoría sobre el final')
    const guardada = await prisma.publicacion.findUnique({ where: { id: pub.id } })
    expect(guardada?.tema).toBe('Teoría')
    const enSeccion = await repo.listarPublicaciones(comunidadId, 'Teoría')
    expect(enSeccion.map((p) => p.id)).toContain(pub.id)
  })

  it('publica una encuesta creando sus opciones', async () => {
    const pub = await repo.crearPublicacion({
      comunidadId,
      usuarioId: USER_ID,
      tipo: 'encuesta',
      seccion: 'Debate',
      titulo: '¿Mejor arco?',
      opciones: ['Marineford', 'Wano'],
    })
    const opciones = await prisma.opcionEncuesta.findMany({ where: { publicacionId: pub.id } })
    expect(opciones.map((o) => o.texto).sort()).toEqual(['Marineford', 'Wano'])
  })
})
