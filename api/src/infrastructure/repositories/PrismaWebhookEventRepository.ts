import { IWebhookEventRepository } from '../../domain/repositories/IWebhookEventRepository'
import { WebhookEvent } from '../../domain/entities/WebhookEvent'
import { getPrismaClient } from '../database/prisma/client'

export class PrismaWebhookEventRepository implements IWebhookEventRepository {
  private get db() {
    return getPrismaClient()
  }

  async findById(id: string): Promise<WebhookEvent | null> {
    const raw = await this.db.webhookEvent.findUnique({ where: { id } })
    return raw ? this.mapear(raw) : null
  }

  async create(data: { id: string; tipo: string }): Promise<WebhookEvent> {
    const raw = await this.db.webhookEvent.create({
      data: {
        id: data.id,
        tipo: data.tipo,
      },
    })
    return this.mapear(raw)
  }

  async delete(id: string): Promise<void> {
    await this.db.webhookEvent.delete({ where: { id } })
  }

  private mapear(raw: { id: string; tipo: string; creadoEn: Date }): WebhookEvent {
    return {
      id: raw.id,
      tipo: raw.tipo,
      creadoEn: raw.creadoEn,
    }
  }
}
