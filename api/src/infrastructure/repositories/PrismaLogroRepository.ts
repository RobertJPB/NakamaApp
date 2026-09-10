import { PrismaClient } from '@prisma/client';
import { ILogroRepository } from '../../domain/repositories/ILogroRepository';

export class PrismaLogroRepository implements ILogroRepository {
  constructor(private prisma: PrismaClient) {}

  async obtenerLogrosUsuario(usuarioId: string): Promise<any[]> {
    const todosLosLogros = await this.prisma.logro.findMany({
      orderBy: { creadoEn: 'asc' }
    });

    const logrosUsuario = await this.prisma.usuarioLogro.findMany({
      where: { usuarioId },
    });

    const obtenidosIds = new Set(logrosUsuario.map(ul => ul.logroId));

    return todosLosLogros.map(logro => ({
      ...logro,
      obtenido: obtenidosIds.has(logro.id),
      obtenidoEn: logrosUsuario.find(ul => ul.logroId === logro.id)?.obtenidoEn || null
    }));
  }

  async obtenerTodosLosLogros(): Promise<any[]> {
    return this.prisma.logro.findMany();
  }

  async otorgarLogro(usuarioId: string, logroId: string): Promise<void> {
    const existe = await this.prisma.usuarioLogro.findUnique({
      where: {
        usuarioId_logroId: {
          usuarioId,
          logroId,
        },
      },
    });

    if (!existe) {
      await this.prisma.usuarioLogro.create({
        data: {
          usuarioId,
          logroId,
        },
      });
    }
  }

  async verificarCondicionLogro(usuarioId: string, condicion: string): Promise<boolean> {
    switch (condicion) {
      case 'PRIMERA_LISTA': {
        const totalAnime = await this.prisma.listaUsuario.count({ where: { usuarioId } });
        const totalManga = await this.prisma.listaUsuarioManga.count({ where: { usuarioId } });
        return (totalAnime + totalManga) > 0;
      }
      case 'CINCO_RESENAS': {
        const totalAnime = await this.prisma.resena.count({ where: { usuarioId } });
        const totalManga = await this.prisma.resenaManga.count({ where: { usuarioId } });
        return (totalAnime + totalManga) >= 5;
      }
      case 'DIEZ_COMPLETADOS': {
        const totalAnime = await this.prisma.listaUsuario.count({ where: { usuarioId, estados: { has: 'completado' } } });
        const totalManga = await this.prisma.listaUsuarioManga.count({ where: { usuarioId, estados: { has: 'completado' } } });
        return (totalAnime + totalManga) >= 10;
      }
      case 'CINCUENTA_COMPLETADOS': {
        const totalAnime = await this.prisma.listaUsuario.count({ where: { usuarioId, estados: { has: 'completado' } } });
        const totalManga = await this.prisma.listaUsuarioManga.count({ where: { usuarioId, estados: { has: 'completado' } } });
        return (totalAnime + totalManga) >= 50;
      }
      case 'PIONERO': {
        return true;
      }
      default:
        return false;
    }
  }

  async obtenerLogroPorCondicion(condicion: string): Promise<any | null> {
    return this.prisma.logro.findFirst({
      where: { condicion },
    });
  }
}
