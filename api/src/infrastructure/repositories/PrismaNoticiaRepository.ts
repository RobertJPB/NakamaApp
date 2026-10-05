import { prisma } from '../database/prisma/client'
import { INoticiaRepository } from '../../domain/repositories/INoticiaRepository'
import { Noticia } from '@prisma/client'

export class PrismaNoticiaRepository implements INoticiaRepository {
  async getRecientes(limit: number): Promise<Noticia[]> {
    return prisma.noticia.findMany({
      take: limit,
      orderBy: { fechaPublicacion: 'desc' },
    })
  }

  async getPopulares(): Promise<Noticia[]> {
    return prisma.noticia.findMany({
      orderBy: { fechaPublicacion: 'desc' },
      take: 3,
    })
  }
}
