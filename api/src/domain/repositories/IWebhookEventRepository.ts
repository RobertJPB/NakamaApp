import { WebhookEvent } from '../entities/WebhookEvent'

export interface IWebhookEventRepository {
  findById(id: string): Promise<WebhookEvent | null>
  create(data: { id: string; tipo: string }): Promise<WebhookEvent>
  delete(id: string): Promise<void>
}
