import { IMerchandisingRepository } from '../../domain/repositories/IMerchandisingRepository'
import { PrismaClient, MerchandisingItem, Prisma } from '@prisma/client'

export class PrismaMerchandisingRepository implements IMerchandisingRepository {
  constructor(private prisma: PrismaClient) {}

  async buscar(
    q: string,
    categoria: string,
    anime: string,
    skip: number,
    take: number
  ): Promise<MerchandisingItem[]> {
    const where = this.buildWhere(q, categoria, anime)
    return this.prisma.merchandisingItem.findMany({
      where,
      orderBy: [{ categoria: { sort: 'asc', nulls: 'last' } }, { creadoEn: 'desc' }],
      skip,
      take,
    })
  }

  async contar(q: string, categoria: string, anime: string): Promise<number> {
    const where = this.buildWhere(q, categoria, anime)
    return this.prisma.merchandisingItem.count({ where })
  }

  private buildWhere(q: string, categoria: string, anime: string) {
    const where: Prisma.MerchandisingItemWhereInput = {}
    if (q) {
      where.OR = [
        { titulo: { contains: q, mode: 'insensitive' } },
        { animeTitulo: { contains: q, mode: 'insensitive' } },
      ]
    }
    if (categoria) {
      where.categoria = { equals: categoria, mode: 'insensitive' }
    }
    if (anime) {
      where.animeTitulo = { contains: anime, mode: 'insensitive' }
    }
    return where
  }

  async findByUrl(url: string): Promise<MerchandisingItem | null> {
    return this.prisma.merchandisingItem.findFirst({ where: { url } })
  }

  async create(data: Prisma.MerchandisingItemCreateInput): Promise<MerchandisingItem> {
    return this.prisma.merchandisingItem.create({ data })
  }

  async update(id: string, data: Prisma.MerchandisingItemUpdateInput): Promise<MerchandisingItem> {
    return this.prisma.merchandisingItem.update({ where: { id }, data })
  }

  async delete(id: string): Promise<void> {
    await this.prisma.merchandisingItem.delete({ where: { id } })
  }

  async findPorAnime(
    animeTitulo: string,
    categoria?: string,
    limit?: number
  ): Promise<MerchandisingItem[]> {
    const where: Prisma.MerchandisingItemWhereInput = {}
    if (animeTitulo) {
      where.animeTitulo = { contains: animeTitulo, mode: 'insensitive' }
    }
    if (categoria) {
      where.categoria = categoria
    }

    return this.prisma.merchandisingItem.findMany({
      where,
      orderBy: { creadoEn: 'desc' },
      ...(limit ? { take: limit } : {}),
    })
  }

  async findTendencias(): Promise<{
    figuras: MerchandisingItem[]
    mangas: MerchandisingItem[]
    ropa: MerchandisingItem[]
  }> {
    const [figuras, mangas, ropa] = await Promise.all([
      this.prisma.merchandisingItem.findMany({
        where: { categoria: 'figuras', imagenUrl: { not: null } },
        orderBy: { creadoEn: 'desc' },
        take: 4,
      }),
      this.prisma.merchandisingItem.findMany({
        where: { categoria: 'mangas', imagenUrl: { not: null } },
        orderBy: { creadoEn: 'desc' },
        take: 1,
      }),
      this.prisma.merchandisingItem.findMany({
        where: { categoria: 'ropa', imagenUrl: { not: null } },
        orderBy: { creadoEn: 'desc' },
        take: 1,
      }),
    ])
    return { figuras, mangas, ropa }
  }
}
