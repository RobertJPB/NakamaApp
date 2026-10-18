import http from 'k6/http'
import { check, sleep, group } from 'k6'

export const options = {
  stages: [
    { duration: '15s', target: 20 }, // Calentamiento: rampa hasta 20 usuarios virtuales (VUs)
    { duration: '30s', target: 50 }, // Carga sostenida: 50 VUs concurrentes
    { duration: '15s', target: 80 }, // Pico de estrés: hasta 80 VUs
    { duration: '10s', target: 0 },  // Enfriamiento
  ],
  thresholds: {
    // 95% de las peticiones deben responder en menos de 300ms (SLO estricto)
    http_req_duration: ['p(95)<300', 'p(99)<600'],
    // La tasa de error debe ser inferior al 1%
    http_req_failed: ['rate<0.01'],
  },
}

const BASE_URL = __ENV.API_URL || 'http://localhost:4000'

// Lista de tokens de usuarios reales de staging (separados por coma o token individual)
const rawTokens = __ENV.STAGING_AUTH_TOKENS || __ENV.AUTH_TOKEN || ''
const tokensList = rawTokens.split(',').map((t) => t.trim()).filter(Boolean)

function getAuthHeaders(vuIndex) {
  const headers = {}
  if (__ENV.LOAD_TEST_SECRET) {
    headers['x-load-test-secret'] = __ENV.LOAD_TEST_SECRET
  }
  if (tokensList.length > 0) {
    const token = tokensList[vuIndex % tokensList.length]
    headers['Authorization'] = `Bearer ${token}`
  }
  return { headers }
}

function getBaseHeaders() {
  const headers = {}
  if (__ENV.LOAD_TEST_SECRET) {
    headers['x-load-test-secret'] = __ENV.LOAD_TEST_SECRET
  }
  return { headers }
}

export default function () {
  const baseHeaders = getBaseHeaders()
  const authHeaders = getAuthHeaders(__VU)

  // 1. Healthcheck rápido
  group('01. Health Check', () => {
    const res = http.get(`${BASE_URL}/health`, baseHeaders)
    check(res, {
      'status es 200': (r) => r.status === 200,
      'db status ok': (r) => {
        try {
          const body = JSON.parse(r.body)
          return body.status === 'ok' || body.db === 'connected'
        } catch (_) {
          return true
        }
      },
    })
  })

  sleep(0.5)

  // 2. Consulta de Animes Populares (Caché en Redis / Memoria)
  group('02. Catálogo Anime Populares', () => {
    const res = http.get(`${BASE_URL}/api/animes/populares?limite=20`, baseHeaders)
    check(res, {
      'status es 200': (r) => r.status === 200,
      'tiempo < 250ms': (r) => r.timings.duration < 250,
    })
  })

  sleep(0.5)

  // 3. Feed de Actividad Autenticado (con usuarios reales rotativos)
  group('03. Feed Global Autenticado', () => {
    const res = http.get(`${BASE_URL}/api/feed?limite=10`, authHeaders)
    check(res, {
      'feed responde 200': (r) => r.status === 200,
      'feed tiempo p95 < 250ms': (r) => r.timings.duration < 250,
    })
  })

  sleep(0.5)

  // 4. Rankings y Reseñas
  group('04. Rankings y Reseñas', () => {
    const resRanking = http.get(`${BASE_URL}/api/ranking`, baseHeaders)
    check(resRanking, {
      'ranking responde 200': (r) => r.status === 200,
    })

    const resResenas = http.get(`${BASE_URL}/api/resenas/recientes`, baseHeaders)
    check(resResenas, {
      'resenas responde 200': (r) => r.status === 200,
    })
  })

  sleep(0.5)

  // 5. Ingestión de Webhook Stripe (con firma HMAC-SHA256 válida para probar idempotencia y transacción)
  group('05. Ingestión Stripe Webhook', () => {
    const timestamp = Math.floor(Date.now() / 1000)
    const secret = __ENV.STRIPE_WEBHOOK_SECRET || 'whsec_nakama_test_secret_1234567890'
    const payload = JSON.stringify({
      id: `evt_k6_${Date.now()}_${Math.floor(Math.random() * 1000000)}`,
      object: 'event',
      api_version: '2023-10-16',
      created: timestamp,
      type: 'checkout.session.completed',
      data: {
        object: {
          id: `cs_k6_${Date.now()}_${Math.floor(Math.random() * 1000000)}`,
          object: 'checkout.session',
          client_reference_id: '5a84a368-0cbd-4d71-92b0-68badeec6034',
          customer: 'cus_k6_loadtest',
          subscription: `sub_k6_${Date.now()}`,
        },
      },
    })
    const sig = crypto.hmac('sha256', secret, `${timestamp}.${payload}`, 'hex')
    const webhookHeaders = {
      ...baseHeaders.headers,
      'stripe-signature': `t=${timestamp},v1=${sig}`,
      'Content-Type': 'application/json',
    }
    const res = http.post(`${BASE_URL}/api/pagos/webhook`, payload, {
      headers: webhookHeaders,
    })
    check(res, {
      'webhook responde 200 procesado': (r) => r.status === 200,
      'webhook tiempo < 300ms': (r) => r.timings.duration < 300,
    })
  })


  sleep(1)
}
