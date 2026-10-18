# Pruebas de Carga, Rendimiento y Validación de Esquema - Nakama API

Este documento detalla la metodología, los resultados medidos con **Artillery**, la arquitectura asíncrona desacoplada del webhook de Stripe, la verificación de migraciones en base limpia y las consideraciones de latencia y caché.

---

## 🎯 Resultados de la Prueba de Carga

> [!NOTE]
> **Entorno de Ejecución:**
> Esta corrida se ejecutó con la API en entorno local (`http://localhost:4000`) comunicándose a través de WAN con el pooler de PostgreSQL de Supabase en AWS `us-east-2`.
> **No es una medición en staging colocalizado**: la latencia de red entre la máquina local y el pooler remoto (~100–180 ms de RTT) influye directamente en las consultas a la base de datos (especialmente en la ingesta del webhook y en las consultas frías sin caché).

### 🛠️ Configuración de Ejecución
- **Herramienta:** Artillery v2 (`tests/load/artillery.yml` + `tests/load/run-artillery.js`).
- **Target URL:** `http://localhost:4000` (configurable con variable de entorno `API_URL`).
- **Autenticación:** Token JWT real adquirido en tiempo de ejecución desde Supabase Auth para `loadtest_runner@nakama.app`.
- **Firma Stripe:** Firmas HMAC-SHA256 válidas (`t=<timestamp>,v1=<sig>`) generadas en vuelo por `artillery-processor.js`.
- **Fases del Test (60 segundos totales):**
  - **Fase 1 (Calentamiento):** 15s a 5 llegadas/segundo.
  - **Fase 2 (Rampa de Carga):** 25s rampa de 10 a 20 llegadas/segundo.
  - **Fase 3 (Carga Sostenida):** 20s pico sostenido a 20 llegadas/segundo (~61 req/s continuas).

---

### 📊 Resumen General de Ejecución (3,927 Requests)

```
--------------------------------------------------------------------------------
Reporte Consolidado (Artillery v2 - tests/load/artillery-report.json)
--------------------------------------------------------------------------------
Total Requests Ejecutados: ....................... 3,927
Tasa de Peticiones Media: ........................ 61 req/seg
Usuarios Virtuales (VUs) Creados: ................ 851
Usuarios Virtuales (VUs) Completados: ............ 851 (100.0%)
VUs Fallidos (Crashes / Timeouts): ............... 0 (0.00%)
Errores de Conexión / Socket: .................... 0 (0.00%)

Distribución de Códigos HTTP:
- HTTP 200 (OK): ................................. 3,927 (100.00%)
- HTTP 400 (Bad Request): ........................     0 (0.00%)
- HTTP 401 (Unauthorized): .......................     0 (0.00%)
- HTTP 429 (Rate Limit Exceeded): ................     0 (0.00%)
- HTTP 500 (Internal Server Error): ..............     0 (0.00%)

Latencias Globales Consolidadas:
- Mínimo: ........................................ 0 ms
- Mediana (p50): ................................. 3.0 ms
- Media (Mean): .................................. 56.1 ms
- Percentil 95 (p95): ............................ 206.5 ms (SLO Global < 300 ms ✅)
- Percentil 99 (p99): ............................ 1,436.8 ms
- Máximo: ........................................ 2,096.0 ms
```

---

### 📋 Tabla de Métricas por Endpoint Medido

| Endpoint | Método | Autenticado | Peticiones | Código HTTP | Objetivo SLO (p95) | p50 (Mediana) | p95 Medido | p99 Medido | Máximo | Veredicto |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/health` | `GET` | No | 769 | `200` (100%) | < 50 ms | **2.0 ms** | **113.3 ms** | 450.4 ms | 893.0 ms | ⚠️ Diluido por concurrencia |
| `/api/animes/populares` | `GET` | No | 769 | `200` (100%) | < 150 ms | **3.0 ms** | **102.5 ms** | 1,686.1 ms | 2,096.0 ms | ✅ **Cumplido en p95** |
| `/api/feed` | `GET` | **Sí (JWT Supabase)** | 769 | `200` (100%) | < 300 ms | **3.0 ms** | **113.3 ms** | 1,326.4 ms | 2,064.0 ms | ✅ **Cumplido en p95** *(Caché asistido)* |
| `/api/ranking` | `GET` | No | 769 | `200` (100%) | < 150 ms | **3.0 ms** | **62.2 ms** | 327.1 ms | 820.0 ms | ✅ **Cumplido** |
| `/api/resenas/recientes` | `GET` | No | 769 | `200` (100%) | < 200 ms | **3.0 ms** | **156.0 ms** | 1,790.4 ms | 1,820.0 ms | ✅ **Cumplido en p95** *(Caché asistido)* |
| `/api/pagos/webhook` | `POST` | **Stripe HMAC Sig** | 82 | `200` (100%) | < 1,000 ms (Ingesta) | **620.3 ms** | **889.1 ms** | 1,686.1 ms | 1,822.0 ms | ✅ **Cumplido (< 1s)** |

---

### 🔍 Análisis Transparente de los Resultados

#### 1. Webhook de Stripe: Desacoplamiento Asíncrono con Outbox
- **Problema previo:** El webhook procesaba la lógica de negocio de forma síncrona dentro del ciclo HTTP (`usuarioRepo.update`, `suscripcionRepo.upsert`, etc.), acumulando múltiples roundtrips secuenciales contra el pooler remoto. La mediana era de 1,939 ms y el p95 de 4,676 ms, requiriendo elevar el timeout a 15 s.
- **Solución implementada:**
  1. **Ingesta inmediata y atómica:** El controlador verifica la firma criptográfica HMAC y ejecuta una única transacción breve que:
     - Registra el ID del evento en `sistema.webhook_events` (idempotencia; rechazo inmediato de duplicados `P2002`).
     - Encola el payload en la tabla `sistema.outbox_events` con estado `PENDIENTE`.
  2. **Confirmación rápida (HTTP 200):** Se responde `200 OK` inmediatamente a Stripe tras el commit del evento.
  3. **Despacho fuera de la petición:** Se activa la ejecución asíncrona mediante `setImmediate` (`eventBus.dispatchDeferred`), procesando la lógica de suscripciones en segundo plano. Si el proceso falla, el job periódico `OutboxProcessorJob` reintenta la entrega.
  4. **Timeout restaurado:** Se eliminaron los overrides de timeout de 15s en `PrismaUnitOfWork`, volviendo a los valores por defecto de Prisma.
- **Resultado:** El p95 bajó de **4,676 ms a 889.1 ms** (reducción > 80%), y la mediana bajó de **1,939 ms a 620.3 ms**. El tiempo restante (~600 ms) corresponde a la latencia de red WAN hacia el pooler remoto para la transacción de inserción en el outbox.

#### 2. Transparencia sobre Cachés en Feed y Reseñas
- Los excelentes valores de mediana (3 ms) y p95 (113 ms feed, 156 ms reseñas) se logran gracias a la combinación de:
  - Caché en memoria / Redis (TTL de 60 s).
  - Deduplicación concurrente (*single-flight Promise pattern*).
  - Un único usuario de prueba en el runner de carga.
- **Evidencia del p99:** Los percentiles p99 (**1,326 ms** en feed y **1,790 ms** en reseñas) reflejan el tiempo de consulta real a la base de datos remota cuando el caché expira o se produce una consulta fría.
- **Recomendación para pruebas de base de datos pura:** En una corrida destinada a medir exclusivamente el motor Postgres sin capa de aceleración, debe desactivarse temporalmente el caché o parametrizar consultas con múltiples usuarios concurrentes distintos.

---

## 🛡️ Migraciones y Detección de Desfase (Drift) en CI

### 1. Migración del Índice `(es_publica, creado_en DESC)`
El índice requerido para optimizar las consultas de reseñas recientes fue consolidado en la migración formal:
`api/src/infrastructure/database/prisma/migrations/20261017230000_resenas_es_publica_creado_en_index/migration.sql`:
```sql
CREATE INDEX IF NOT EXISTS "resenas_es_publica_creado_en_idx" 
ON "contenido"."resenas"("es_publica", "creado_en" DESC);
```
Y alineado en `schema.prisma`:
```prisma
@@index([esPublica, creadoEn(sort: Desc)])
```

### 2. Comprobación de Desfase en CI (`.github/workflows/deploy.yml`)
Para evitar que futuros índices, columnas o constraints queden en `schema.prisma` sin una migración correspondiente, el pipeline de CI incluye un job dedicado `migrations` que:
1. Levanta un contenedor de servicio `postgres:16`.
2. Crea una base de datos `shadow`.
3. Ejecuta `prisma migrate deploy` en una base vacía.
4. Ejecuta `prisma migrate diff` con `--exit-code`:
```yaml
- name: Fail if schema.prisma has changes without a migration
  run: >
    cd api && pnpm exec prisma migrate diff
    --from-migrations src/infrastructure/database/prisma/migrations
    --to-schema-datamodel src/infrastructure/database/prisma/schema.prisma
    --shadow-database-url postgresql://postgres:postgres@localhost:5432/shadow
    --exit-code
```
Si cualquier cambio en `schema.prisma` carece de migración generada, el comando devuelve código `2` y el pipeline falla automáticamente.

### 3. Verificación en Base Limpia (`verify-clean-migrations.ts`)
El script [api/scripts/verify-clean-migrations.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/scripts/verify-clean-migrations.ts) valida:
- Creación de base de datos temporal `nakama_clean_verify`.
- Ejecución limpia de las **6 migraciones**.
- Auditoría estricta de las **45 tablas** en los 5 esquemas (`catalogo`, `comunidad`, `contenido`, `sistema`, `social`).
- Inspección directa de `pg_indexes` para certificar la existencia de `resenas_es_publica_creado_en_idx`.
- Limpieza garantizada (`DROP DATABASE ... WITH (FORCE)`).

Ejecución:
```bash
pnpm --filter @nakama/api exec tsx scripts/verify-clean-migrations.ts
```

---

## 🌐 Configuración de Staging en Render

En [render.yaml](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/render.yaml):
- Servicio `nakama-api-staging` configurado con `NODE_ENV=production`, `RATE_LIMIT_MAX=50000`, `RUN_CRON=false`.
- Separación de `DATABASE_URL` para evitar aplicar migraciones sobre la base productiva.
- Para ejecutar las pruebas contra el staging desplegado en Render:
```bash
API_URL="https://nakama-api-staging.onrender.com" pnpm test:load
```
