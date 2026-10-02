import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../../infrastructure/database/prisma/client'
import { PrismaFeedRepository } from '../../infrastructure/repositories/PrismaFeedRepository'

const feedRepo = new PrismaFeedRepository()

describe.skipIf(!process.env.TEST_DATABASE_URL)(
  'Integracion con Base de Datos: Auth, Permisos y Likes Concurrentes',
  () => {
    let mainUserId: string
    let publicacionId: string

    beforeAll(async () => {
      // 1. Crear un usuario de prueba
      const u = await prisma.usuario.create({
        data: {
          id: 'test_user_' + Date.now(),
          email: 'test_user_likes@example.com',
          username: 'testuser_' + Date.now(),
          nombreDisplay: 'Usuario Test',
          rol: 'USER',
        },
      })
      mainUserId = u.id

      // 2. Crear una publicación en feed global (sin comunidad)
      const p = await prisma.publicacion.create({
        data: {
          usuarioId: mainUserId,
          titulo: 'Publicacion de prueba',
          contenido: 'Prueba de likes concurrentes',
          tipo: 'texto',
        },
      })
      publicacionId = p.id
    })

    afterAll(async () => {
      // Limpieza solo si se crearon
      if (publicacionId) {
        await prisma.reaccionPublicacion.deleteMany({
          where: { publicacionId },
        })
        await prisma.publicacion.delete({
          where: { id: publicacionId },
        })
      }
      if (mainUserId) {
        await prisma.usuario.delete({
          where: { id: mainUserId },
        })
      }
    })

    it('Likes concurrentes del mismo usuario no causan múltiples incrementos (idempotencia)', async () => {
      // Disparar 5 toggleLike concurrentes del MISMO usuario a la MISMA publicacion
      const promesas = Array.from({ length: 5 }).map(() =>
        feedRepo.toggleLike(publicacionId, mainUserId)
      )

      await Promise.allSettled(promesas)

      // El resultado final debe ser 1 like si la transacción/bloqueo fue correcto
      const pubFinal = await prisma.publicacion.findUnique({
        where: { id: publicacionId },
        include: { reacciones: true },
      })

      expect(pubFinal?.totalLikes).toBeLessThanOrEqual(1)
      expect(pubFinal?.reacciones.length).toBeLessThanOrEqual(1)
    })

    it('Auth - No permite crear publicación si no está autenticado / es inválido', async () => {
      const pub = feedRepo.crearPublicacion({
        usuarioId: 'usuario-falso-inexistente',
        contenido: 'falso',
      })

      await expect(pub).rejects.toThrow()
    })

    it('Permisos - No permite borrar publicacion de otro usuario', async () => {
      const u2 = await prisma.usuario.create({
        data: {
          id: 'test_user2_' + Date.now(),
          email: 'u2_' + Date.now() + '@example.com',
          username: 'u2_' + Date.now(),
          nombreDisplay: 'Usuario Test 2',
          rol: 'USER',
        },
      })

      // U2 intenta borrar la publicacion de mainUser
      const del = feedRepo.eliminarPublicacion(publicacionId, u2.id)
      await expect(del).rejects.toThrow()

      // Limpieza de u2
      await prisma.usuario.delete({ where: { id: u2.id } })
    })
  }
)
