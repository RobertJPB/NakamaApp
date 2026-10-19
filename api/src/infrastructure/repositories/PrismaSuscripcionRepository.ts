import { ISuscripcionRepository } from '../../domain/repositories/ISuscripcionRepository'
import { Suscripcion } from '../../domain/entities/Suscripcion'
import { getPrismaClient } from '../database/prisma/client'
import { unitOfWork } from '../database/PrismaUnitOfWork'
import { Suscripcion as PrismaSuscripcion } from '@prisma/client'

export class PrismaSuscripcionRepository implements ISuscripcionRepository {
  private get db() {
    return getPrismaClient()
  }

  async findByUsuarioId(usuarioId: string): Promise<Suscripcion | null> {
    const raw = await this.db.suscripcion.findUnique({ where: { usuarioId } })
    return raw ? this.mapear(raw) : null
  }

  async findByExternalCustomerId(customerId: string): Promise<Suscripcion | null> {
    const raw = await this.db.suscripcion.findFirst({ where: { externalCustomerId: customerId } })
    return raw ? this.mapear(raw) : null
  }

  async create(data: Partial<Suscripcion>): Promise<Suscripcion> {
    const raw = await this.db.suscripcion.create({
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
    const raw = await this.db.suscripcion.update({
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
    const raw = await this.db.suscripcion.upsert({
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
    await this.db.suscripcion.delete({ where: { id } })
  }

  async activarSuscripcionTransaccional(
    usuarioId: string,
    customerId: string,
    subscriptionId: string
  ): Promise<void> {
    await unitOfWork.runInTransaction(async () => {
      await getPrismaClient().usuario.update({
        where: { id: usuarioId },
        data: { esPremium: true },
      })
      await this.upsert(usuarioId, {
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
      })
    })
  }

  async cancelarSuscripcionTransaccional(suscripcionId: string, usuarioId: string): Promise<void> {
    await unitOfWork.runInTransaction(async () => {
      await getPrismaClient().usuario.update({
        where: { id: usuarioId },
        data: { esPremium: false },
      })
      await this.update(suscripcionId, {
        estado: 'cancelada',
        externalSubscriptionId: null,
      })
    })
  }

  async actualizarEstadoTransaccional(
    suscripcionId: string,
    usuarioId: string,
    estado: string,
    esPremium: boolean
  ): Promise<void> {
    await unitOfWork.runInTransaction(async () => {
      await getPrismaClient().usuario.update({
        where: { id: usuarioId },
        data: { esPremium },
      })
      await this.update(suscripcionId, { estado })
    })
  }

  private mapear(raw: PrismaSuscripcion): Suscripcion {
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
