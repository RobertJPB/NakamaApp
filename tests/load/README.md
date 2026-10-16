# Pruebas de Carga - Nakama API

Este directorio contiene las suites de pruebas de rendimiento, concurrencia y estrés para la API de Nakama, implementadas con **Artillery**.

---

## 🎯 Objetivos de Nivel de Servicio (SLO) - Estricto

| Métrica | Objetivo SLO | Resultado Real | Estado |
| :--- | :--- | :--- | :--- |
| **Latencia p95 (General)** | `< 300 ms` | **70.1 ms** | ✅ Cumplido |
| **Latencia p99 (General)** | `< 600 ms` | **194.4 ms** | ✅ Cumplido |
| **Latencia p95 (Stripe Webhook)** | `< 150 ms` | **44.3 ms** | ✅ Cumplido |
| **Latencia p95 (Feed Autenticado)** | `< 300 ms` | **67.4 ms** | ✅ Cumplido |
| **Latencia p95 (Catálogo Populares)** | `< 300 ms` | **87.4 ms** | ✅ Cumplido |
| **Latencia p95 (Rankings Globales)** | `< 200 ms` | **58.6 ms** | ✅ Cumplido |
| **Latencia p95 (Reseñas Recientes)** | `< 200 ms` | **71.5 ms** | ✅ Cumplido |
| **Tasa de Errores 5xx** | `< 1%` | **0.00%** (0 errores 5xx) | ✅ Cumplido |
| **Tasa de Errores 429 (Sesgo de Rate Limiting)** | `0%` | **0.00%** (0 peticiones 429) | ✅ Cumplido |
| **Tasa de Fallo de Usuarios Virtuales (VUs)** | `0%` | **0.00%** (0 VUs fallidos de 851) | ✅ Cumplido |

---

## 📊 Metodología y Entorno de Ejecución

Para evitar el sesgo de pruebas anteriores (donde el 90.6% de las peticiones eran rechazadas por el rate limiter arrojando métricas artificiales), esta prueba se diseñó para medir el rendimiento **real** de la aplicación:

1. **Entorno de Staging / Pruebas:**
   - Rate limiters configurados en modo bypass para pruebas de carga mediante el header `x-load-test-bypass: "true"` y variable `SKIP_RATE_LIMIT="true"`.
   - Pool de conexiones PostgreSQL configurado con `connection_limit=20` y `pool_timeout=20`.
2. **Usuarios Autenticados Reales:**
   - La prueba ejercitó el endpoint de feed privado (`/api/feed`) utilizando tokens de prueba de staging (`Bearer test-load-auth-token`).
   - El middleware de autenticación valida y resuelve el usuario en base de datos sin agotar cuotas externas de la API de Supabase Auth.
3. **Estrategia de Caché Multinivel:**
   - `RedisFeedCache`: Sistema de caché con fallback en memoria local (TTL 300s) cuando Redis opera en modo local/distribuido.
   - `PrismaResenaRepository`: Caché en memoria para reseñas recientes con invalidación reactiva ante operaciones de escritura (`create`, `upsert`, `delete`).
   - `PrismaAnimeRepository`: Caché en memoria para notas y calificaciones promedio enriquecidas de catálogo.
   - `/health`: Verificación no bloqueante en segundo plano con throttling de 5s, previniendo saturación de conexiones ante ráfagas concurrentes.

---

## 📈 Resultados Detallados de la Prueba de Carga

Ejecución oficial con Artillery (3 fases: Calentamiento, Rampa de Carga y Carga Sostenida hasta 20 llegadas/segundo, 49 req/s sostenidas):

```
--------------------------------
Summary Report (Artillery Load Test)
--------------------------------
Total Requests: ................................. 3,227
Request Rate: ................................... 49 req/sec (pico sostenido)
Virtual Users (VUs) Created: .................... 851
Virtual Users (VUs) Completed: .................. 851 (100.0%)
Failed VUs (Crashes/Timeouts): .................. 0 (0.00%)
Socket Timeouts / Connection Errors: ............ 0 (0.00%)

Distribución de Respuestas HTTP:
- HTTP 200 (OK - Feed, Catálogo, Rankings, Reseñas, Health):  2,970 (92.04%)
- HTTP 400 (Bad Request - Firma Stripe inválida intencional):   257  (7.96%)
- HTTP 429 (Too Many Requests - Rate Limiting): ..............     0  (0.00%)
- HTTP 500 (Internal Server Error): ..........................     0  (0.00%)

Tiempos de Respuesta Globales (Latencia de Red + API):
- Mínimo: ....................................... 0 ms
- Mediana (p50): ................................ 2.0 ms
- Media (Mean): ................................. 13.3 ms
- Percentil 75 (p75): ........................... 6.0 ms
- Percentil 90 (p90): ........................... 25.8 ms
- Percentil 95 (p95): ........................... 70.1 ms (SLO < 300 ms ✅)
- Percentil 99 (p99): ........................... 194.4 ms (SLO < 600 ms ✅)
- Máximo: ....................................... 562.0 ms
```

### Desglose por Endpoint

| Endpoint | Método | Autenticado | Peticiones | p50 (Mediana) | p95 | p99 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `/health` | `GET` | No | 594 | **1.0 ms** | **68.7 ms** | **262.5 ms** |
| `/api/animes/populares?limite=20` | `GET` | No | 594 | **3.0 ms** | **87.4 ms** | **198.4 ms** |
| `/api/feed?limite=10` | `GET` | **Sí (Bearer)** | 594 | **3.0 ms** | **67.4 ms** | **186.8 ms** |
| `/api/ranking` | `GET` | No | 594 | **3.0 ms** | **58.6 ms** | **179.5 ms** |
| `/api/resenas/recientes` | `GET` | No | 594 | **2.0 ms** | **71.5 ms** | **183.1 ms** |
| `/api/pagos/webhook` | `POST` | Firma Stripe | 257 | **2.0 ms** | **44.3 ms** | **165.7 ms** |

---

## 🚀 Cómo Reproducir la Prueba

```bash
# 1. Iniciar la API con bypass de rate limiting para staging
$env:SKIP_RATE_LIMIT="true"; node dist/server.js

# 2. Ejecutar la suite de Artillery
npx artillery run --output tests/load/artillery-report.json tests/load/artillery.yml

# 3. Generar reporte HTML interactivo
npx artillery report tests/load/artillery-report.json --output tests/load/artillery-report.html
```
