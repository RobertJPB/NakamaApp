import { IWebhookEventRepository } from '../../domain/repositories/IWebhookEventRepository'
import { WebhookEvent } from '../../domain/entities/WebhookEvent'
import { prisma } from '../database/prisma/client'

export class PrismaWebhookEventRepository implements IWebhookEventRepository {
  async findById(id: string): Promise<WebhookEvent | null> {
    const raw = await prisma.webhookEvent.findUnique({ where: { id } })
    return raw ? this.mapear(raw) : null
  }

  async create(data: { id: string; tipo: string }): Promise<WebhookEvent> {
    const raw = await prisma.webhookEvent.create({
      data: {
        id: data.id,
        tipo: data.tipo,
      },
    })
    return this.mapear(raw)
  }

  async delete(id: string): Promise<void> {
    await prisma.webhookEvent.delete({ where: { id } })
  }

  private mapear(raw: any): WebhookEvent {
    return {
      id: raw.id,
      tipo: raw.tipo,
      creadoEn: raw.creadoEn,
    }
  }
}
