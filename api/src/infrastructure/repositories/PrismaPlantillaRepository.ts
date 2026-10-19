import { prisma } from '../database/prisma/client'
import { IPlantillaRepository } from '../../domain/repositories/IPlantillaRepository'
import { PlantillaTierList, Prisma } from '@prisma/client'

export class PrismaPlantillaRepository implements IPlantillaRepository {
  async listar(): Promise<PlantillaTierList[]> {
    return prisma.plantillaTierList.findMany({
      orderBy: { creadoEn: 'desc' },
      include: {
        usuario: {
          select: {
            username: true,
            nombreDisplay: true,
            avatarUrl: true,
          },
        },
      },
      take: 50,
    })
  }

  async crear(dto: {
    nombre: string
    datos: unknown
    usuarioId: string
  }): Promise<PlantillaTierList> {
    return prisma.plantillaTierList.create({
      data: {
        nombre: dto.nombre,
        datos: dto.datos as Prisma.InputJsonValue,
        usuarioId: dto.usuarioId,
      },
      include: {
        usuario: {
          select: {
            username: true,
            nombreDisplay: true,
            avatarUrl: true,
          },
        },
      },
    })
  }

  async eliminar(id: string, usuarioId: string): Promise<void> {
    await prisma.plantillaTierList.deleteMany({
      where: {
        id,
        usuarioId,
      },
    })
  }
}
