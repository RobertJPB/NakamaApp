import { PrismaClient } from '@prisma/client';
import { ILogroRepository } from '../../domain/repositories/ILogroRepository';

export class PrismaLogroRepository implements ILogroRepository {
  constructor(private prisma: PrismaClient) {}

  async obtenerLogrosUsuario(usuarioId: string): Promise<any[]> {
    return this.prisma.usuarioLogro.findMany({
      where: { usuarioId },
      include: {
        logro: true,
      },
    });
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
    // Ejemplo básico: Si la condición es "RESENAS_10", chequear cuántas reseñas tiene.
    if (condicion.startsWith('RESENAS_')) {
      const cantidadRequerida = parseInt(condicion.split('_')[1], 10);
      const totalResenas = await this.prisma.resena.count({
        where: { usuarioId },
      });
      return totalResenas >= cantidadRequerida;
    }
    
    // Si la condición es "LISTA_50", chequear cuántos animes tiene en la lista
    if (condicion.startsWith('LISTA_')) {
      const cantidadRequerida = parseInt(condicion.split('_')[1], 10);
      const totalEnLista = await this.prisma.listaUsuario.count({
        where: { usuarioId },
      });
      return totalEnLista >= cantidadRequerida;
    }

    return false;
  }

  async obtenerLogroPorCondicion(condicion: string): Promise<any | null> {
    return this.prisma.logro.findFirst({
      where: { condicion },
    });
  }
}
