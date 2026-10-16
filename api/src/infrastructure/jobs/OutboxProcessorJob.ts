import cron from 'node-cron'
import { logger } from '../../config/logger'
import { OutboxEventBus } from '../events/OutboxEventBus'

export class OutboxProcessorJob {
  private static isRunning = false

  static init(eventBus: OutboxEventBus) {
    // Procesar eventos pendientes de outbox cada 2 minutos
    cron.schedule('*/2 * * * *', async () => {
      await OutboxProcessorJob.process(eventBus)
    })
  }

  static async process(
    eventBus: OutboxEventBus
  ): Promise<{ procesados: number; fallidos: number }> {
    if (this.isRunning) {
      return { procesados: 0, fallidos: 0 }
    }

    this.isRunning = true
    try {
      const resultado = await eventBus.processPendingEvents(50)
      if (resultado.procesados > 0 || resultado.fallidos > 0) {
        logger.info(
          { procesados: resultado.procesados, fallidos: resultado.fallidos },
          '[OutboxProcessorJob] Lote de eventos en outbox procesado'
        )
      }
      return resultado
    } catch (error) {
      logger.error({ err: error }, '[OutboxProcessorJob] Error procesando eventos en outbox:')
      return { procesados: 0, fallidos: 0 }
    } finally {
      this.isRunning = false
    }
  }
}
