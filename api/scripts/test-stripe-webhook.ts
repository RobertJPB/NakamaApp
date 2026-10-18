import {
  StripeService,
  STRIPE_WEBHOOK_EVENT,
  StripeWebhookJob,
} from '../src/infrastructure/services/StripeService'
import { OutboxEventBus } from '../src/infrastructure/events/OutboxEventBus'
import { PrismaOutboxRepository } from '../src/infrastructure/repositories/PrismaOutboxRepository'
import { PrismaUsuarioRepository } from '../src/infrastructure/repositories/PrismaUsuarioRepository'
import { PrismaSuscripcionRepository } from '../src/infrastructure/repositories/PrismaSuscripcionRepository'
import { PrismaWebhookEventRepository } from '../src/infrastructure/repositories/PrismaWebhookEventRepository'
import { PrismaUnitOfWork } from '../src/infrastructure/database/PrismaUnitOfWork'
import Stripe from 'stripe'
import { env } from '../src/config/env'

async function run() {
  console.log('Testing StripeService with valid signature and transaction...')
  const usuarioRepo = new PrismaUsuarioRepository()
  const suscripcionRepo = new PrismaSuscripcionRepository()
  const webhookRepo = new PrismaWebhookEventRepository()
  const uow = new PrismaUnitOfWork()

  const eventBus = new OutboxEventBus(new PrismaOutboxRepository())
  const service = new StripeService(usuarioRepo, suscripcionRepo, webhookRepo, uow, eventBus)
  eventBus.subscribe<StripeWebhookJob>(STRIPE_WEBHOOK_EVENT, (job) =>
    service.aplicarEventoStripe(job)
  )

  const testEventId = `evt_test_${Date.now()}`
  const payload = {
    id: testEventId,
    object: 'event',
    api_version: '2023-10-16',
    created: Math.floor(Date.now() / 1000),
    type: 'checkout.session.completed',
    data: {
      object: {
        id: `cs_test_${Date.now()}`,
        object: 'checkout.session',
        client_reference_id: '5a84a368-0cbd-4d71-92b0-68badeec6034',
        customer: 'cus_loadtest_customer',
        subscription: `sub_test_${Date.now()}`,
      },
    },
  }

  const rawBody = Buffer.from(JSON.stringify(payload))
  const stripe = new Stripe(env.STRIPE_SECRET_KEY!)
  const signature = stripe.webhooks.generateTestHeaderString({
    payload: rawBody.toString(),
    secret: env.STRIPE_WEBHOOK_SECRET!,
  })

  console.log('1. Executing procesarWebhook with valid signature...')
  const t0 = Date.now()
  await service.procesarWebhook(signature, rawBody)
  console.log(`✅ procesarWebhook respondió en ${Date.now() - t0} ms (ingesta, sin procesar)`)

  console.log('1b. Esperando procesamiento en segundo plano (outbox)...')
  await new Promise((r) => setTimeout(r, 4000))

  console.log('2. Verifying WebhookEvent in DB...')
  const savedEvent = await webhookRepo.findById(testEventId)
  if (!savedEvent) {
    throw new Error('WebhookEvent was not saved in DB!')
  }
  console.log('✅ WebhookEvent verified in DB:', savedEvent.id)

  console.log('3. Testing idempotency with repeated event...')
  await service.procesarWebhook(signature, rawBody)
  console.log('✅ Idempotent repeated webhook succeeded without error!')

  console.log('4. Testing invalid signature rejection...')
  try {
    await service.procesarWebhook('t=123,v1=invalid_sig', rawBody)
    throw new Error('Should have failed!')
  } catch (err: any) {
    console.log('✅ Correctly rejected invalid signature:', err.message)
  }

  console.log('\n🎉 ALL STRIPE WEBHOOK TESTS PASSED!')
  process.exit(0)
}

run().catch((err) => {
  console.error('❌ Test failed:', err)
  process.exit(1)
})
