import { ISuscripcionRepository } from '../../domain/repositories/ISuscripcionRepository'
import { Suscripcion } from '../../domain/entities/Suscripcion'
import { prisma } from '../database/prisma/client'

export class PrismaSuscripcionRepository implements ISuscripcionRepository {
  async findByUsuarioId(usuarioId: string): Promise<Suscripcion | null> {
    const raw = await prisma.suscripcion.findUnique({ where: { usuarioId } })
    return raw ? this.mapear(raw) : null
  }

  async findByExternalCustomerId(customerId: string): Promise<Suscripcion | null> {
    const raw = await prisma.suscripcion.findFirst({ where: { externalCustomerId: customerId } })
    return raw ? this.mapear(raw) : null
  }

  async create(data: Partial<Suscripcion>): Promise<Suscripcion> {
    const raw = await prisma.suscripcion.create({
      data: {
        usuarioId: data.usuarioId!,
        proveedor: data.proveedor,
        estado: data.estado,
        plan: data.plan,
        renovacionAutomatica: data.renovacionAutomatica,
        fechaInicio: data.fechaInicio,
        fechaFin: data.fechaFin,
        externalCustomerId: data.externalCustomerId,
        externalSubscriptionId: data.externalSubscriptionId,
      },
    })
    return this.mapear(raw)
  }

  async update(id: string, data: Partial<Suscripcion>): Promise<Suscripcion> {
    const raw = await prisma.suscripcion.update({
      where: { id },
      data: {
        proveedor: data.proveedor,
        estado: data.estado,
        plan: data.plan,
        renovacionAutomatica: data.renovacionAutomatica,
        fechaFin: data.fechaFin,
        externalCustomerId: data.externalCustomerId,
        externalSubscriptionId: data.externalSubscriptionId,
      },
    })
    return this.mapear(raw)
  }

  async upsert(
    usuarioId: string,
    data: { update: Partial<Suscripcion>; create: Partial<Suscripcion> }
  ): Promise<Suscripcion> {
    const raw = await prisma.suscripcion.upsert({
      where: { usuarioId },
      update: {
        estado: data.update.estado,
        externalCustomerId: data.update.externalCustomerId,
        externalSubscriptionId: data.update.externalSubscriptionId,
        fechaFin: data.update.fechaFin,
        renovacionAutomatica: data.update.renovacionAutomatica,
      },
      create: {
        usuarioId,
        estado: data.create.estado ?? 'activa',
        externalCustomerId: data.create.externalCustomerId,
        externalSubscriptionId: data.create.externalSubscriptionId,
        proveedor: data.create.proveedor ?? 'stripe',
        plan: data.create.plan ?? 'plus',
      },
    })
    return this.mapear(raw)
  }

  async delete(id: string): Promise<void> {
    await prisma.suscripcion.delete({ where: { id } })
  }

  async activarSuscripcionTransaccional(
    usuarioId: string,
    customerId: string,
    subscriptionId: string
  ): Promise<void> {
    await prisma.$transaction([
      prisma.usuario.update({
        where: { id: usuarioId },
        data: { esPremium: true },
      }),
      prisma.suscripcion.upsert({
        where: { usuarioId },
        update: {
          estado: 'activa',
          externalCustomerId: customerId,
          externalSubscriptionId: subscriptionId,
        },
        create: {
          usuarioId,
          estado: 'activa',
          externalCustomerId: customerId,
          externalSubscriptionId: subscriptionId,
          proveedor: 'stripe',
          plan: 'plus',
        },
      }),
    ])
  }

  async cancelarSuscripcionTransaccional(
    suscripcionId: string,
    usuarioId: string
  ): Promise<void> {
    await prisma.$transaction([
      prisma.usuario.update({
        where: { id: usuarioId },
        data: { esPremium: false },
      }),
      prisma.suscripcion.update({
        where: { id: suscripcionId },
        data: {
          estado: 'cancelada',
          externalSubscriptionId: null,
        },
      }),
    ])
  }

  async actualizarEstadoTransaccional(
    suscripcionId: string,
    usuarioId: string,
    estado: string,
    esPremium: boolean
  ): Promise<void> {
    await prisma.$transaction([
      prisma.usuario.update({
        where: { id: usuarioId },
        data: { esPremium },
      }),
      prisma.suscripcion.update({
        where: { id: suscripcionId },
        data: { estado },
      }),
    ])
  }

  private mapear(raw: any): Suscripcion {
    return {
      id: raw.id,
      usuarioId: raw.usuarioId,
      proveedor: raw.proveedor,
      estado: raw.estado,
      plan: raw.plan,
      renovacionAutomatica: raw.renovacionAutomatica,
      fechaInicio: raw.fechaInicio,
      fechaFin: raw.fechaFin ?? undefined,
      externalCustomerId: raw.externalCustomerId ?? undefined,
      externalSubscriptionId: raw.externalSubscriptionId ?? undefined,
      creadoEn: raw.creadoEn,
      actualizadoEn: raw.actualizadoEn,
    }
  }
}
