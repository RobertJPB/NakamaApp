# Pruebas de Carga - Nakama API

Este directorio contiene la suite de pruebas de rendimiento, concurrencia y estrés para la API de Nakama, implementada con **Artillery** y **k6**.

---

## 🎯 Objetivos de Nivel de Servicio (SLO)

| Métrica | Objetivo SLO | Criterio de Aceptación |
| :--- | :--- | :--- |
| **Latencia p95 (General)** | `< 300 ms` | Percentil 95 de todas las respuestas bajo carga sostenida |
| **Latencia p99 (General)** | `< 600 ms` | Percentil 99 sin degradación severa |
| **Latencia p95 (Stripe Webhook)** | `< 150 ms` | Ingestión rápida e idempotente en transacción |
| **Latencia p95 (Feed Autenticado)** | `< 300 ms` | Feed privado con validación real de sesión (HTTP 200) |
| **Latencia p95 (Catálogo Populares)** | `< 300 ms` | Consulta de catálogo asistida por Redis |
| **Latencia p95 (Rankings Globales)** | `< 200 ms` | Ranking global de animes |
| **Latencia p95 (Reseñas Recientes)** | `< 200 ms` | Reseñas recientes con caché reactiva (TTL 30s) |
| **Tasa de Errores 5xx** | `< 1%` | Máximo permitido de fallos internos del servidor |
| **Tasa de Errores 429** | `0%` | 0 rechazos de rate limit durante la prueba en Staging |

> 📌 **Nota:** Para que las métricas reflejen la capacidad del sistema y no respuestas de error, el endpoint `/api/feed` exige estrictamente código `200` (cualquier `401` por token ausente o caducado invalida la prueba).

---

## 🛡️ Seguridad y Ausencia de Puertas Traseras

1. **Cero Bypass en Producción:**
   - Si `NODE_ENV === 'production'`, el middleware de rate limiting (`limiterGeneral`, `limiterProxyImagen`, `limiterWrite`) **nunca** permite omitir los límites (`return false` incondicional).
   - No existe ningún header mágico sin secreto (se eliminó `x-load-test-bypass`).
   - `render.yaml` tiene configurado explícitamente `NODE_ENV: production`.

2. **⚠️ Importante para entornos Staging con `NODE_ENV=production`:**
   - Si tu entorno de Staging está configurado con `NODE_ENV=production` (práctica estándar para replicar producción con exactitud), **ningún header de bypass funcionará por diseño de seguridad**.
   - Para ejecutar pruebas de carga en ese entorno sin topar con el límite por IP (429), se debe elevar el límite configurando la variable de entorno:
     ```env
     RATE_LIMIT_MAX=50000
     ```
     o bien `RATE_LIMIT_DISABLED=true` en las variables de entorno de Staging.

3. **Autenticación Real con Supabase (Cero Tokens Falsos):**
   - El token hardcodeado `test-load-auth-token` ha sido completamente eliminado del middleware.
   - Las pruebas de carga requieren usuarios reales aprovisionados en Supabase Staging, inyectando su JWT mediante `AUTH_TOKEN` o `STAGING_AUTH_TOKENS` (separados por coma para rotar entre múltiples usuarios en k6).

---

## ⚙️ Arquitectura de Caché y Resiliencia

1. **`RedisFeedCache` (Redis-First con Fallback Corto):**
   - **TTL en Redis:** 45 segundos.
   - **Consistencia entre Instancias:** Si la clave no existe en Redis (por expiración o invalidación cruzada por otra instancia), retorna `null` y no sirve datos obsoletos de memoria.
   - **TTL de Fallback en Memoria:** 30 segundos, únicamente activo como degradación elegante ante indisponibilidad de Redis.
2. **`PrismaResenaRepository` & `PrismaAnimeRepository`:**
   - Caché local en memoria con TTL corto de 30 segundos e invalidación inmediata en escrituras (`create`, `upsert`, `delete`).
3. **Endpoint `/health` y Throttling de Conexiones:**
   - La verificación activa contra la base de datos se ejecuta en segundo plano con un throttle de 5 segundos (`now - lastHealthCheck > 5000`), protegiendo el pool PostgreSQL de saturación ante probes frecuentes.
   - Arranca optimista en `connected`; ante caídas de la base de datos, converge a `disconnected` en un lapso de hasta 5 segundos.

---

## 🚀 Ejecución de la Prueba de Carga

```bash
# 1. Variables de entorno apuntando a Staging con usuario y secreto
export API_URL="https://nakama-api-staging.onrender.com"
export AUTH_TOKEN="eyJhbGciOiJIUzI1NiIsIn..."
export LOAD_TEST_SECRET="secreto_si_staging_no_es_production"

# 2. Ejecutar suite de Artillery
npx artillery run --output tests/load/artillery-report.json tests/load/artillery.yml

# 3. Generar reporte visual interactivo
npx artillery report tests/load/artillery-report.json --output tests/load/artillery-report.html
```
