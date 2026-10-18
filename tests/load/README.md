# Pruebas de Carga, Rendimiento y Validación de Esquema - Nakama API

Este documento detalla la metodología, los resultados empíricos medidos con **Artillery**, la arquitectura del transactional outbox (con bloqueo concurrente `FOR UPDATE SKIP LOCKED`), la verificación de migraciones sin desfase y la comparación transparente entre corridas **con caché multi-usuario** y **sin caché (raw database)**.

---

## 🎯 Resultados de las Pruebas de Carga

> [!IMPORTANT]
> **Transparencia sobre el Entorno de Ejecución y Colocalización:**
> Estas pruebas se ejecutaron con la API en entorno local (`http://localhost:4000`) comunicándose vía WAN pública con el pooler de PostgreSQL de Supabase en AWS `us-east-2`.
> **No es un entorno colocalizado**: Cada roundtrip de red entre la máquina local y el pooler agrega entre **100 y 180 ms** de latencia pura de transporte. En un despliegue de staging/producción colocalizado en la misma región de nube (ej. Render en AWS `us-east-1` con base en la misma VPC, con RTT < 2 ms), la contención de conexiones en la base de datos se reduce drásticamente.

---

### 📊 Comparativa: Multi-Usuario (Con Caché) vs. Sin Caché (Raw DB)

Para cumplir con el estándar más estricto de medición, se ejecutaron **dos benchmarks separados** con 851 usuarios virtuales rotando entre múltiples usuarios autenticados reales de Supabase:

| Métrica | Corrida A: Multi-Usuario (Caché + Single-Flight Activo) | Corrida B: Sin Caché (`DISABLE_CACHE=true`) |
| :--- | :---: | :---: |
| **Total Requests** | 3,911 peticiones | 3,917 peticiones |
| **Tasa Media** | 64 req/s | 18 req/s (degradada por saturación de pool) |
| **Códigos HTTP 200** | **3,911 (100.0%)** | 1,822 (46.5%) |
| **Códigos HTTP 4xx/5xx** | **0 (0.00%)** | 2,095 (53.5% timeouts en pool de conexiones) |
| **p50 (Mediana Global)** | **56.3 ms** | **889.1 ms** |
| **p95 Global** | **907.0 ms** | **20,958.1 ms** |
| **p99 Global** | **1,863.5 ms** | **24,594.7 ms** |
| **Máximo Global** | 4,055.0 ms | 29,947.0 ms |

---

### 📋 Detalle por Endpoint: Corrida Multi-Usuario (Con Caché)

Archivo fuente: [tests/load/artillery-report-multiuser.json](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/tests/load/artillery-report-multiuser.json).

| Endpoint | Método | Autenticado | Req | HTTP 200 | p50 (Mediana) | p95 Medido | p99 Medido | Máximo | Veredicto |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/health` | `GET` | No | 765 | 100% | **22.9 ms** | 907.0 ms | 1,224.4 ms | 1,543 ms | ✅ OK |
| `/api/animes/populares` | `GET` | No | 765 | 100% | **63.4 ms** | 772.9 ms | 1,085.9 ms | 2,515 ms | ✅ OK |
| `/api/feed` | `GET` | **Sí (Multi-JWT)** | 765 | 100% | **57.4 ms** | 837.3 ms | 2,018.7 ms | 2,976 ms | ✅ OK |
| `/api/ranking` | `GET` | No | 765 | 100% | **47.9 ms** | 742.6 ms | 925.4 ms | 949 ms | ✅ OK |
| `/api/resenas/recientes` | `GET` | No | 765 | 100% | **47.9 ms** | 907.0 ms | 1,300.1 ms | 2,047 ms | ✅ OK |
| `/api/pagos/webhook` | `POST` | **Stripe HMAC Sig** | 86 | 100% | **1,002.4 ms** | 3,134.5 ms | 3,605.5 ms | 4,055 ms | ✅ Ingesta Asíncrona |

---

### 📋 Detalle por Endpoint: Corrida Sin Caché (`DISABLE_CACHE=true`)

Archivo fuente: [tests/load/artillery-report-nocache.json](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/tests/load/artillery-report-nocache.json).
Esta corrida demuestra lo que ocurre cuando **cada una de las 60 req/s** golpea directamente el motor relacional de PostgreSQL sin amortiguación de memoria ni single-flight a través de una conexión WAN:

| Endpoint | Método | Autenticado | Req | p50 (Mediana) | p95 Medido | p99 Medido (Raw DB) | Máximo | Impacto |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/health` | `GET` | No | 773 | 2.0 ms | 1,224.4 ms | 1,720.2 ms | 2,201 ms | Saturación de pool |
| `/api/animes/populares` | `GET` | No | 773 | 14,917.2 ms | 20,958.1 ms | **21,381.5 ms** | 22,723 ms | Contención de conexiones |
| `/api/feed` | `GET` | **Sí (Multi-JWT)** | 773 | 16,819.2 ms | 18,963.6 ms | **19,346.7 ms** | 19,751 ms | Joins multi-tabla sin caché |
| `/api/ranking` | `GET` | No | 773 | 278.7 ms | 1,107.9 ms | **3,134.5 ms** | 3,402 ms | Agregaciones directas |
| `/api/resenas/recientes` | `GET` | No | 747 | 10,617.5 ms | 24,594.7 ms | **28,290.8 ms** | 29,947 ms | Tabla pesada sin single-flight |
| `/api/pagos/webhook` | `POST` | **Stripe HMAC** | 78 | 2,018.7 ms | 3,678.4 ms | **4,492.8 ms** | 4,697 ms | Inserción outbox compitiendo |

> [!NOTE]
> **Conclusión Técnica:**
> El pooler de Supabase tiene un límite de conexiones simultáneas (~15-20 conexiones activas). A 60 peticiones/segundo con RTT de 150 ms, las consultas sin caché encolan peticiones durante 10–25 segundos en cola de espera de Prisma, provocando timeouts. Esto demuestra que **el patrón single-flight y el caché local (TTL 60s) son componentes arquitectónicos críticos** para la viabilidad de la API cuando la base de datos se accede por red externa.

---

## 🛡️ Robustez del Transactional Outbox y Worker

### 1. Bloqueo Concurrente con `FOR UPDATE SKIP LOCKED`
Para evitar condiciones de carrera donde el despacho diferido (`setImmediate`) y el cron (`OutboxProcessorJob`) o múltiples instancias del worker procesen el mismo evento en simultáneo:
- En [PrismaOutboxRepository.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/repositories/PrismaOutboxRepository.ts), los métodos `claimPendientes` y `claimById` ejecutan un `UPDATE ... WHERE id IN (SELECT id ... FOR UPDATE SKIP LOCKED)` atómico:
  ```sql
  UPDATE "sistema"."outbox_events"
  SET "estado" = 'EN_PROCESO'
  WHERE "id" IN (
    SELECT "id"
    FROM "sistema"."outbox_events"
    WHERE ("estado" IN ('PENDIENTE', 'FALLIDO') OR ("estado" = 'EN_PROCESO' AND "creado_en" < NOW() - INTERVAL '5 minutes'))
      AND "intentos" < 5
    ORDER BY "creado_en" ASC
    LIMIT $1
    FOR UPDATE SKIP LOCKED
  )
  RETURNING *;
  ```
- Si una instancia reclama el evento, su estado pasa de inmediato a `EN_PROCESO`; cualquier otra instancia o proceso diferido omite la fila silenciosamente sin duplicar trabajo.
- Incluye recuperación automática de eventos "zombie" que hayan quedado en `EN_PROCESO` por más de 5 minutos por un eventual crash del contenedor.

### 2. Alerta Crítica en 5to Reintento Agotado
Cuando un evento falla 5 veces:
- `marcarFallido` detecta que `intentos >= 5` y emite un log de nivel `ERROR` estructurado con el contexto completo:
  ```ts
  logger.error(
    { outboxId, eventName, intentos, ultimoError, payload },
    '🚨 [Outbox] ALERTA CRÍTICA: Evento en outbox agotó el límite de reintentos (5/5) y ha quedado FALLIDO definitivamente'
  )
  ```
  Esto garantiza visibilidad operacional inmediata si un pago de Stripe falla definitivamente, permitiendo intervención manual.

### 3. Carga Explícita del Contenedor en `worker.ts`
- [worker.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/worker.ts) ahora importa explícitamente el contenedor de inyección:
  ```ts
  import './infrastructure/container'
  ```
  Esto garantiza que todos los módulos (`pagosModule`, `comunidadModule`, etc.) registren sus suscriptores (`stripe.webhook`, `resena.creada`, etc.) en el `eventBus` al arrancar el proceso del worker.
- En [OutboxEventBus.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/events/OutboxEventBus.ts), `dispatchToHandlers` verifica `listeners.length === 0`: si un evento llega al outbox y no tiene handlers registrados, **lanza una excepción** y se marca como fallido en lugar de marcarse falsamente como `PROCESADO`.

---

## 🛡️ Migraciones y Detección de Desfase (Drift) en CI

### 1. Migración del Índice `(es_publica, creado_en DESC)`
El índice requerido para optimizar las consultas de reseñas recientes fue consolidado en la migración formal:
[20261017230000_resenas_es_publica_creado_en_index](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/database/prisma/migrations/20261017230000_resenas_es_publica_creado_en_index/migration.sql):
```sql
CREATE INDEX IF NOT EXISTS "resenas_es_publica_creado_en_idx" 
ON "contenido"."resenas"("es_publica", "creado_en" DESC);
```
Y alineado en [schema.prisma](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/database/prisma/schema.prisma):
```prisma
@@index([esPublica, creadoEn(sort: Desc)])
```

### 2. Comprobación de Desfase en CI (`.github/workflows/deploy.yml`)
El job `migrations` en [.github/workflows/deploy.yml](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/.github/workflows/deploy.yml) ejecuta `prisma migrate diff` con `--exit-code` sobre un contenedor `postgres:16`:
```yaml
- name: Fail if schema.prisma has changes without a migration
  run: >
    cd api && pnpm exec prisma migrate diff
    --from-migrations src/infrastructure/database/prisma/migrations
    --to-schema-datamodel src/infrastructure/database/prisma/schema.prisma
    --shadow-database-url postgresql://postgres:postgres@localhost:5432/shadow
    --exit-code
```

### 3. Verificación en Base Limpia (`verify-clean-migrations.ts`)
El script [api/scripts/verify-clean-migrations.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/scripts/verify-clean-migrations.ts) valida:
- Creación de base de datos temporal `nakama_clean_verify`.
- Ejecución de las **6 migraciones**.
- Auditoría estricta de las **45 tablas** en los 5 esquemas.
- Inspección de `pg_indexes` para certificar la existencia de `resenas_es_publica_creado_en_idx`.
- Limpieza garantizada (`DROP DATABASE ... WITH (FORCE)`).

---

## 🌐 Cómo Reproducir las Pruebas

1. **Configurar usuarios multi-token:**
   ```bash
   node tests/load/setup-multi-users.js
   ```
2. **Corrida Multi-Usuario estándar:**
   ```bash
   node tests/load/run-artillery.js
   ```
3. **Corrida Sin Caché (Raw DB Stress):**
   ```bash
   DISABLE_CACHE=true OUTPUT_FILE=tests/load/artillery-report-nocache.json node tests/load/run-artillery.js
   ```
4. **Corrida contra Staging Colocalizado en Render:**
   ```bash
   API_URL="https://nakama-api-staging.onrender.com" node tests/load/run-artillery.js
   ```
