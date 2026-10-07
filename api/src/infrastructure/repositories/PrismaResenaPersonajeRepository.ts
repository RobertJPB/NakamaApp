import { prisma } from '../database/prisma/client'
import { IResenaPersonajeRepository } from '../../domain/repositories/IResenaPersonajeRepository'
import { Prisma, ResenaPersonaje } from '@prisma/client'

export class PrismaResenaPersonajeRepository implements IResenaPersonajeRepository {
  async findByUsuarioYPersonaje(
    usuarioId: string,
    personajeId: string
  ): Promise<ResenaPersonaje | null> {
    return prisma.resenaPersonaje.findUnique({
      where: { usuarioId_personajeId: { usuarioId, personajeId } },
    })
  }

  async crear(data: {
    usuarioId: string
    personajeId: string
    animeId: string
    calificacion: number
    contenido?: string
    contieneSpoiler?: boolean
  }): Promise<ResenaPersonaje> {
    const { usuarioId, personajeId, animeId, calificacion, contenido, contieneSpoiler } = data

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const resena = await tx.resenaPersonaje.create({
        data: {
          usuarioId,
          personajeId,
          animeId,
          calificacion,
          contenido,
          contieneSpoiler: contieneSpoiler ?? false,
          esPublica: true,
        },
        include: {
          usuario: {
            select: {
              id: true,
              username: true,
              nombreDisplay: true,
              avatarUrl: true,
              marcoUrl: true,
            },
          },
          personaje: { select: { id: true, nombre: true, imagenUrl: true } },
          anime: { select: { id: true, titulo: true, externalId: true } },
        },
      })

      // Crear publicación automática en el feed
      await tx.publicacion.create({
        data: {
          usuarioId,
          tipo: 'resena_personaje',
          resenaPersonajeId: resena.id,
          contenido: null,
        },
      })

      return resena
    })
  }
}
