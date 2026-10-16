import http from 'k6/http'
import { check, sleep, group } from 'k6'

// Configuración de ejecución y objetivos SLO (Service Level Objectives)
export const options = {
  stages: [
    { duration: '20s', target: 20 },  // Calentamiento: rampa hasta 20 usuarios virtuales (VUs)
    { duration: '1m',  target: 50 },  // Carga sostenida: 50 VUs concurrentes
    { duration: '30s', target: 100 }, // Pico de estrés: hasta 100 VUs
    { duration: '20s', target: 0 },   // Enfriamiento ordenado
  ],
  thresholds: {
    // 95% de las peticiones deben responder en menos de 300ms
    http_req_duration: ['p(95)<300', 'p(99)<600'],
    // La tasa de error debe ser inferior al 1%
    http_req_failed: ['rate<0.01'],
  },
}

const BASE_URL = __ENV.API_URL || 'http://localhost:3000'

export default function () {
  // 1. Healthcheck rápido
  group('01. Health Check', () => {
    const res = http.get(`${BASE_URL}/health`)
    check(res, {
      'status es 200': (r) => r.status === 200,
      'db status ok': (r) => {
        try {
          const body = JSON.parse(r.body)
          return body.status === 'ok' || body.database === 'connected'
        } catch (_) {
          return true
        }
      },
    })
  })

  sleep(0.5)

  // 2. Consulta de Animes Populares y en Emisión (Endpoints cacheados en Redis)
  group('02. Catálogo Anime Populares', () => {
    const res = http.get(`${BASE_URL}/api/animes/populares?limite=20`)
    check(res, {
      'status es 200': (r) => r.status === 200,
      'tiempo < 250ms': (r) => r.timings.duration < 250,
      'retorna array de animes': (r) => {
        try {
          const data = JSON.parse(r.body)
          return Array.isArray(data) || Array.isArray(data.items)
        } catch (_) {
          return false
        }
      },
    })
  })

  sleep(0.5)

  // 3. Búsqueda de Anime con filtros
  group('03. Búsqueda de Animes', () => {
    const queries = ['Naruto', 'One Piece', 'Attack on Titan', 'Jujutsu']
    const query = queries[Math.floor(Math.random() * queries.length)]
    const res = http.get(`${BASE_URL}/api/animes/buscar?q=${query}&limite=10`)
    check(res, {
      'status es 200': (r) => r.status === 200,
    })
  })

  sleep(0.5)

  // 4. Feed de Actividad Social
  group('04. Feed Global', () => {
    const res = http.get(`${BASE_URL}/api/feed?limite=15`)
    check(res, {
      'status es 200': (r) => r.status === 200,
    })
  })

  sleep(0.5)

  // 5. Rankings Top
  group('05. Rankings', () => {
    const res = http.get(`${BASE_URL}/api/rankings/top-animes`)
    check(res, {
      'status es 200': (r) => r.status === 200,
    })
  })

  sleep(1)
}
