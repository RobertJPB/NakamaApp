import { PrismaClient } from '@prisma/client'
import { IReporteRepository } from '../../domain/repositories/IReporteRepository'
import { Reporte } from '../../domain/entities/Reporte'

export class ReporteRepository implements IReporteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(
    data: Omit<Reporte, 'id' | 'estado' | 'creadoEn' | 'actualizadoEn'>
  ): Promise<Reporte> {
    const res = await this.prisma.reporte.create({
      data: {
        reportadorId: data.reportadorId,
        reportadoId: data.reportadoId,
        tipoContenido: data.tipoContenido,
        contenidoId: data.contenidoId,
        motivo: data.motivo,
        descripcion: data.descripcion,
      },
    })
    return res as Reporte
  }

  async findById(id: string): Promise<Reporte | null> {
    const res = await this.prisma.reporte.findUnique({
      where: { id },
      include: {
        reportador: { select: { username: true, nombreDisplay: true, avatarUrl: true } },
        reportado: { select: { username: true, nombreDisplay: true, avatarUrl: true } },
      },
    })
    return res as Reporte | null
  }

  async findAll(filtros?: { estado?: string }): Promise<Reporte[]> {
    const where: import("@prisma/client").Prisma.ReporteWhereInput = {}
    if (filtros?.estado) where.estado = filtros.estado

    const res = await this.prisma.reporte.findMany({
      where,
      orderBy: { creadoEn: 'desc' },
      include: {
        reportador: { select: { username: true, nombreDisplay: true, avatarUrl: true } },
        reportado: { select: { username: true, nombreDisplay: true, avatarUrl: true } },
      },
    })
    return res as Reporte[]
  }

  async update(id: string, data: Partial<Reporte>): Promise<Reporte> {
    const res = await this.prisma.reporte.update({
      where: { id },
      data: {
        estado: data.estado,
        resueltoPorId: data.resueltoPorId,
        notasAdmin: data.notasAdmin,
      },
    })
    return res as Reporte
  }
}
