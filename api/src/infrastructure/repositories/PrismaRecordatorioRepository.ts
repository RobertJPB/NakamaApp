import { PrismaClient, RecordatorioEstreno } from '@prisma/client'
import { IRecordatorioRepository } from '../../domain/repositories/IRecordatorioRepository'

export class PrismaRecordatorioRepository implements IRecordatorioRepository {
  constructor(private prisma: PrismaClient) {}

  async findActivosByUsuario(usuarioId: string): Promise<RecordatorioEstreno[]> {
    return this.prisma.recordatorioEstreno.findMany({
      where: { usuarioId, notificado: false },
    })
  }

  async toggleRecordatorio(
    usuarioId: string,
    data: { externalId: string; titulo: string; imagenUrl?: string; fechaEstreno?: Date }
  ): Promise<{ activo: boolean }> {
    const existente = await this.prisma.recordatorioEstreno.findUnique({
      where: {
        usuarioId_externalId: {
          usuarioId,
          externalId: data.externalId,
        },
      },
    })

    if (existente) {
      await this.prisma.recordatorioEstreno.delete({
        where: { id: existente.id },
      })
      return { activo: false }
    } else {
      await this.prisma.recordatorioEstreno.create({
        data: {
          usuarioId,
          externalId: data.externalId,
          titulo: data.titulo,
          imagenUrl: data.imagenUrl,
          fechaEstreno: data.fechaEstreno,
        },
      })
      return { activo: true }
    }
  }

  async findPendientesDeNotificar(hastaFecha: Date): Promise<RecordatorioEstreno[]> {
    return this.prisma.recordatorioEstreno.findMany({
      where: {
        notificado: false,
        fechaEstreno: { lte: hastaFecha },
      },
    })
  }

  async marcarNotificados(ids: string[]): Promise<void> {
    if (ids.length === 0) return
    await this.prisma.recordatorioEstreno.updateMany({
      where: { id: { in: ids } },
      data: { notificado: true },
    })
  }
}
