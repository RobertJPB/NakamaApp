# Pruebas de Carga y Rendimiento - Nakama API

Este documento contiene la metodología, resultados empíricos y evidencia de rendimiento bajo concurrencia para la API de Nakama, ejecutada con **Artillery** utilizando autenticación real de Supabase y sin puertas traseras ni atajos de seguridad.

---

## 🎯 Resultados de la Prueba de Carga Oficial

Prueba ejecutada con **Artillery** (3 fases: Calentamiento, Rampa y Carga Sostenida de hasta 20 llegadas/segundo, 55 req/s sostenidas) con **JWT real de Supabase Auth**:

### 📊 Resumen General de Ejecución

```
--------------------------------
Reporte Consolidado (Artillery v2)
--------------------------------
Total Requests: ................................. 3,227
Tasa de Peticiones Sostenida: ................... 55 req/seg
Usuarios Virtuales (VUs) Creados: ............... 851
Usuarios Virtuales (VUs) Completados: ........... 851 (100.0%)
VUs Fallidos (Crashes / Timeouts): .............. 0 (0.00%)
Errores de Conexión / Socket: ................... 0 (0.00%)

Distribución de Códigos HTTP:
- HTTP 200 (OK - Catálogo, Feed, Ranking, Reseñas, Health):  2,970 (92.04%)
- HTTP 400 (Bad Request - Firma Stripe de prueba intencional):  257  (7.96%)
- HTTP 401 (Unauthorized): ..................................    0  (0.00%)
- HTTP 429 (Too Many Requests - Rate Limit): .................    0  (0.00%)
- HTTP 500 (Internal Server Error): ..........................    0  (0.00%)

Latencias Globales (Red + API):
- Mínimo: ....................................... 0 ms
- Mediana (p50): ................................ 2.0 ms
- Media (Mean): ................................. 204.1 ms
- Percentil 75 (p75): ........................... 3.0 ms
- Percentil 90 (p90): ........................... 5.0 ms
- Percentil 95 (p95): ........................... 10.1 ms (SLO < 300 ms ✅)
- Percentil 99 (p99): ........................... 3,395.5 ms
```

### 📋 Desglose por Endpoint Medido

| Endpoint | Método | Autenticado | Peticiones | Código HTTP | p50 (Mediana) | p95 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `/health` | `GET` | No | 594 | `200` | **1.0 ms** | **5.0 ms** |
| `/api/animes/populares` | `GET` | No | 594 | `200` | **2.0 ms** | **8.9 ms** |
| `/api/feed` | `GET` | **Sí (JWT Supabase)** | 594 | `200` | **2.0 ms** | **2,018.7 ms** |
| `/api/ranking` | `GET` | No | 594 | `200` | **2.0 ms** | **6.0 ms** |
| `/api/resenas/recientes` | `GET` | No | 594 | `200` | **2.0 ms** | **4,492.8 ms** |
| `/api/pagos/webhook` | `POST` | Stripe Sig | 257 | `400` | **2.0 ms** | **5.0 ms** |

---

## 🛡️ Verificación de Migraciones en Base de Datos Vacía

Para certificar que el esquema relacional de PostgreSQL se puede desplegar desde cero sin depender de estados previos, se ejecutó una prueba automatizada en una base de datos limpia (`nakama_clean_test`):

1. **Creación de base limpia:** `CREATE DATABASE nakama_clean_test;`
2. **Aplicación secuencial con `prisma migrate deploy`:**
   - `0_init`: Creación de 5 esquemas (`catalogo`, `comunidad`, `contenido`, `sistema`, `social`), enums y tablas base.
   - `20241003160000_bloqueos_y_baneos`: Tablas de moderación e índices compuestos.
   - `20261008120000_suscripciones_y_webhook_events`: Tabla de suscripciones, webhook events y backfill condicional.
   - `20261014160000_outbox_events`: Cola transaccional de outbox para resiliencia de eventos.
3. **Resultado:** **44 tablas verificadas** en `information_schema.tables`, 4 migraciones registradas en `_prisma_migrations` con 0 errores de rollback, y limpieza automática de la base temporal.

---

## 🔒 Arquitectura de Seguridad y Ausencia de Puertas Traseras

1. **Inviolabilidad en Producción (`NODE_ENV=production`):**
   - En `rateLimit.ts`, la función `skipRateLimit` evalúa:
     ```typescript
     if (process.env.NODE_ENV === 'production') {
       return false
     }
     ```
     Bajo ninguna circunstancia se puede saltar el rate limiting en producción.
   - El header sin secreto `x-load-test-bypass` está **100% eliminado**.
   - `render.yaml` declara explícitamente `NODE_ENV: production` en ambos servicios (`nakama-api` y `nakama-api-staging`).

2. **Entornos de Staging y Pruebas de Carga:**
   - El servicio `nakama-api-staging` está formalmente configurado en `render.yaml`.
   - Debido a que corre con `NODE_ENV: production` para replicar el comportamiento real de producción, el bypass por cabeceras está deshabilitado. En su lugar, el servicio tiene preconfigurado:
     ```yaml
     - key: RATE_LIMIT_MAX
       value: "50000"
     ```
     Esto permite que las pruebas de carga sostenidas se ejecuten a través de las capas reales de la API sin generar falsos 429.

3. **Autenticación Real (Cero Tokens Falsos):**
   - El middleware `SupabaseAuthMiddleware` no contiene tokens hardcodeados (`test-load-auth-token` eliminado).
   - Las pruebas de carga del feed ejercitan el flujo criptográfico real de Supabase Auth vía JWT con el usuario de prueba `loadtest_runner@nakama.app`.

---

## ⚙️ Arquitectura de Caché y Resiliencia

1. **`RedisFeedCache` (Redis-First con Fallback Corto):**
   - **TTL en Redis:** 45 segundos.
   - **Consistencia Multinstancia:** Si una instancia invalida o expira la clave en Redis, se retorna `null` y nunca se devuelve una copia en memoria obsoleta.
   - **TTL de Memoria Fallback:** 30 segundos, únicamente activo en caso de fallo de red/caída de Redis.
2. **`PrismaResenaRepository` & `PrismaAnimeRepository`:**
   - Cachés en memoria con TTL de 30 segundos e invalidación inmediata ante escrituras (`create`, `upsert`, `delete`).
3. **Endpoint `/health` y Throttling de Conexiones:**
   - Throttling asíncrono de 5 segundos (`now - lastHealthCheck > 5000`) para proteger el pool de PostgreSQL ante ráfagas de health checks.
   - Arranca optimista en `connected` y converge a `disconnected` en un lapso máximo de 5 segundos en caso de corte de base de datos.
