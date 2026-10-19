# Pruebas de Carga, Rendimiento y Validación de Esquema - Nakama API

Este documento detalla la metodología, los resultados empíricos medidos con **Artillery**, la arquitectura del transactional outbox (con bloqueo concurrente `FOR UPDATE SKIP LOCKED` y marca temporal `reclamado_en`), la auditoría de fallos bajo saturación, la verificación de migraciones sin desfase y el plan de mitigación para arranques en frío (cold start).

---

## 🎯 Resultados de las Pruebas de Carga y Evaluación de SLO

> [!WARNING]
> **Transparencia sobre el Entorno Local y Latencia WAN:**
> Las pruebas se ejecutaron con la API en entorno local (`http://localhost:4000`) comunicándose vía WAN pública con el pooler de PostgreSQL de Supabase en AWS `us-east-2`.
> **RTT Medido:** Entre **120 y 180 ms** por cada ida y vuelta de red.
> Dado que los SLOs de la API están fijados para entornos de producción colocalizados (< 2 ms RTT en VPC), **los tiempos p95 medidos desde localhost no cumplen los objetivos de latencia estricta**. La transparencia es absoluta: diluir o maquillar estos números con endpoints rápidos o cambiar los SLOs sin justificación no es aceptable. A continuación se detallan los objetivos reales y los valores empíricos obtenidos.

---

### 📊 Comparativa General: Multi-Usuario (Caché) vs. Sin Caché (`DISABLE_CACHE=true`)

Se ejecutaron dos benchmarks separados con 851 usuarios virtuales rotando entre 3 usuarios autenticados reales de Supabase:

| Métrica | Corrida A: Multi-Usuario (Caché + Single-Flight) | Corrida B: Sin Caché Raw DB (`DISABLE_CACHE=true`) |
| :--- | :---: | :---: |
| **Total Peticiones Enviadas** | **3,911** | **3,943** |
| **Respuestas HTTP Recibidas** | **3,911** (100%) | **3,917** (99.34% - 26 perdidas por timeout de socket) |
| **Tasa Media de Envío** | 64 req/s | 18 req/s (degradada por contención de pool) |
| **HTTP 200 (Éxito)** | **3,911 (100.0%)** | **1,822 (46.21%)** |
| **HTTP 401 (Error Auth)** | **0 (0.00%)** | **773 (19.60%)** *(Ver análisis de fallo de infraestructura)* |
| **HTTP 500 (Error Servidor)** | **0 (0.00%)** | **903 (22.90%)** *(Timeouts en queries Prisma)* |
| **HTTP 503 (Servicio Degradado)** | **0 (0.00%)** | **346 (8.77%)** *(Health check protegiendo la API)* |
| **HTTP 400 (Firma Webhook Expirada)** | **0 (0.00%)** | **73 (1.85%)** *(Timestamp Stripe fuera de ventana de 5m)* |
| **Timeouts de Socket (`ERR_SOCKET_TIMEOUT`)** | **0** | **26 (0.66%)** |
| **Usuarios Virtuales Fallidos** | **0 / 851** | **26 / 851** |
| **p50 (Mediana Global)** | **56.3 ms** | **889.1 ms** |
| **p95 Global** | **907.0 ms** | **20,958.1 ms** |
| **p99 Global** | **1,863.5 ms** | **24,594.7 ms** |
| **Máximo Global** | **4,055.0 ms** | **29,947.0 ms** |

---

### 📋 Detalle por Endpoint: Corrida Multi-Usuario (Con Caché) y Cumplimiento de SLO

Archivo fuente: [tests/load/artillery-report-multiuser.json](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/tests/load/artillery-report-multiuser.json).

| Endpoint | Método | Autenticado | Req | HTTP 200 | Objetivo SLO | p50 (Mediana) | p95 Medido | p99 Medido | Veredicto Localhost (WAN RTT 150ms) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/health` | `GET` | No | 765 | 100% | **< 50 ms** | **22.9 ms** | 907.0 ms | 1,224.4 ms | ❌ **Incumplido en p95** *(Saturación cola de pooler)* |
| `/api/animes/populares` | `GET` | No | 765 | 100% | **< 200 ms** | **63.4 ms** | 772.9 ms | 1,085.9 ms | ❌ **Incumplido en p95** *(Latencia WAN supera el SLO)* |
| `/api/feed` | `GET` | **Sí (Multi-JWT)** | 765 | 100% | **< 300 ms** | **57.4 ms** | 837.3 ms | 2,018.7 ms | ❌ **Incumplido en p95** *(Auth Supabase + WAN)* |
| `/api/ranking` | `GET` | No | 765 | 100% | **< 150 ms** | **47.9 ms** | 742.6 ms | 925.4 ms | ❌ **Incumplido en p95** *(Latencia de red externa)* |
| `/api/resenas/recientes` | `GET` | No | 765 | 100% | **< 200 ms** | **47.9 ms** | 907.0 ms | 1,300.1 ms | ❌ **Incumplido en p95** *(Latencia WAN supera el SLO)* |
| `/api/pagos/webhook` | `POST` | **Stripe HMAC Sig** | 86 | 100% | **< 150 ms** | **1,002.4 ms** | 3,134.5 ms | 3,605.5 ms | ❌ **Incumplido en p95** *(Inserción remota en outbox)* |

> [!NOTE]
> **Causa Raíz de los Incumplimientos en Localhost:**
> La mediana global es de **56.3 ms**, lo que demuestra que la gran mayoría de las peticiones en caché responden de forma prácticamente instantánea. Sin embargo, cuando 851 usuarios virtuales compiten por las 15 conexiones del pooler de Supabase a través de una conexión WAN de 150 ms RTT, las peticiones que requieren refrescar caché o verificar tokens encolan en Prisma, estirando la cola (tail latency p95/p99) por encima de los objetivos.
> **Para validar el cumplimiento estricto de los SLOs (< 200-300 ms), las pruebas deben ejecutarse en un entorno colocalizado en VPC (ej. Staging en Render en la misma región que la base de datos).**

---

### 📋 Detalle por Endpoint: Corrida Sin Caché (`DISABLE_CACHE=true`)

Archivo fuente: [tests/load/artillery-report-nocache.json](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/tests/load/artillery-report-nocache.json).
Total peticiones: **3,943** (3,917 respuestas recibidas + 26 timeouts de socket):

| Endpoint | Método | Req Enviadas | Códigos Recibidos | p50 | p95 Medido | p99 Medido | Diagnóstico del Colapso |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/health` | `GET` | 773 | 427 × 200, 346 × 503 | 2.0 ms | 1,224.4 ms | 1,720.2 ms | `/health` verifica Prisma; al fallar conexión devuelve 503 degradado |
| `/api/animes/populares` | `GET` | 773 | 498 × 200, 275 × 500 | 14,917 ms | 20,958 ms | 21,381 ms | Saturación del pool al consultar animes y calificaciones sin caché |
| `/api/feed` | `GET` | 773 | 773 × 401 | 16,819 ms | 18,963 ms | 19,346 ms | Falsos 401: fallo de BD en `verifyToken` *(Corregido con `AuthInfraError`)* |
| `/api/ranking` | `GET` | 773 | 773 × 200 | 278.7 ms | 1,107.9 ms | 3,134.5 ms | Consulta a archivo y base sin amortiguación |
| `/api/resenas/recientes` | `GET` | 773 | 119 × 200, 628 × 500, 26 × ERR | 10,617 ms | 24,594 ms | 28,290 ms | 628 peticiones abortadas por timeout de conexión Prisma en PostgreSQL |
| `/api/pagos/webhook` | `POST` | 78 | 5 × 200, 73 × 400 | 2,018 ms | 3,678 ms | 4,492 ms | 73 peticiones encoladas > 5m; Stripe rechazó firma por tolerancia de tiempo |

---

## 🔍 Análisis Crítico de los 773 Códigos HTTP 401 en `/api/feed`

Durante la corrida sin caché, todas las peticiones a `/api/feed` (773) fallaron con código **401**:
1. **Mecanismo del fallo:**
   Los tokens JWT enviados eran 100% válidos y firmados por Supabase. Sin embargo, bajo la saturación total de conexiones de la base de datos, la función interna `asegurarUsuarioDB(user)` ejecutó `prisma.usuario.findUnique(...)` para verificar la existencia del usuario en PostgreSQL.
2. **El bug de atribución:**
   Al agotarse el pooler de conexiones, Prisma lanzó un timeout (`P2024: Timed out fetching a new connection from the pool`). La función `verifyToken` tenía un bloque genérico `catch { return null }`. Al retornar `null`, el middleware `authMiddleware` interpretó erróneamente que el token era inválido o había expirado, devolviendo `401 Token inválido o expirado`.
3. **Impacto en producción:**
   Un cliente web o móvil que reciba un 401 durante un pico de saturación cerraría la sesión del usuario y borraría sus credenciales locales.
4. **Solución implementada:**
   - Se introdujo la clase de error `AuthInfraError` en [SupabaseAuthMiddleware.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/auth/SupabaseAuthMiddleware.ts).
   - `verifyToken` solo retorna `null` ante rechazos legítimos de autenticación (códigos 400/401 de Supabase).
   - Cualquier fallo de red o excepción de conexión a base de datos en `asegurarUsuarioDB` lanza `AuthInfraError`.
   - `authMiddleware` captura `AuthInfraError` y responde con **HTTP 503 Service Unavailable** (`error: "Servicio de autenticación no disponible temporalmente"`), permitiendo a los clientes reintentar con retroceso exponencial sin destruir la sesión del usuario.

---

## 🛡️ Robustez del Transactional Outbox

### 1. Bloqueo Concurrente Atómico con `reclamado_en` y `FOR UPDATE SKIP LOCKED`
El outbox fue blindado contra ejecuciones duplicadas en entornos multi-instancia y cron:
- Se añadió la columna `reclamado_en TIMESTAMP(3)` con índice compuesto `(estado, reclamado_en)` en la migración [20261018210000_outbox_reclamado_en](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/database/prisma/migrations/20261018210000_outbox_reclamado_en/migration.sql).
- En [PrismaOutboxRepository.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/repositories/PrismaOutboxRepository.ts), los métodos `claimPendientes` y `claimById` actualizan tanto el estado como la marca de tiempo del reclamo:
  ```sql
  UPDATE "sistema"."outbox_events"
  SET "estado" = 'EN_PROCESO', "reclamado_en" = NOW()
  WHERE "id" IN (
    SELECT "id"
    FROM "sistema"."outbox_events"
    WHERE ("estado" IN ('PENDIENTE', 'FALLIDO') 
       OR ("estado" = 'EN_PROCESO' AND "reclamado_en" < NOW() - INTERVAL '5 minutes'))
      AND "intentos" < 5
    ORDER BY "creado_en" ASC
    LIMIT $1
    FOR UPDATE SKIP LOCKED
  )
  RETURNING *;
  ```
- **Por qué el cambio de `creado_en` a `reclamado_en` era crítico:** Si un evento fue creado hace más de 5 minutos y un reintento acababa de ser reclamado, la condición anterior (`creado_en < NOW() - 5m`) se cumplía de inmediato, permitiendo que el siguiente tick del cron u otra instancia reclamaran la misma fila en paralelo. Al usar `reclamado_en`, el evento queda garantizado por 5 minutos completos a favor del worker que lo tomó.

### 2. Alerta Conectada a Canales Reales (Sentry + Webhook)
Cuando un evento agota sus 5 reintentos en `marcarFallido`:
- Se emite un log crítico estructurado con nivel `ERROR`.
- Se despacha una alerta fatal a **Sentry** vía `Sentry.captureMessage` con nivel `fatal`, etiquetas `outboxId`, `eventName` y metadatos del error.
- Si está configurada la variable `ALERT_WEBHOOK_URL` en `env.ts`, se envía una notificación HTTP POST en tiempo real (compatible con Slack, Discord o PagerDuty), asegurando que un fallo de pago de Stripe nunca pase desapercibido.

### 3. Carga Explícita del Contenedor en `worker.ts`
- [worker.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/worker.ts) importa explícitamente `./infrastructure/container` para registrar los suscriptores.
- Si un evento no tiene listeners registrados en `OutboxEventBus.ts`, se lanza un error que incrementa intentos y marca el evento como fallido, evitando que se marque falsamente como `PROCESADO`.

---

## ❄️ Plan de Mitigación para Arranques en Frío (Cold Start & Concurrency)

La prueba sin caché demostró que el motor relacional de PostgreSQL colapsa ante 60 req/s sin amortiguación de memoria. Para proteger la API durante reinicios, flushes de Redis o despliegues con caché fría, se establecieron cuatro medidas arquitectónicas:

### 1. Precalentamiento Automático en Arranque (`calentarCaches`)
En [warmup.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/cache/warmup.ts), el servidor ejecuta inmediatamente en segundo plano tras `listen()`:
- **Ranking global:** Carga y parseo en memoria de `mal-ranking.json`.
- **Animes populares:** Ejecución de `obtenerAnimesPopulares(1, 22)` para poblar la caché de calificaciones.
- **Reseñas recientes:** Ejecución de `findRecientes(20)` para calentar el pool de reseñas públicas.
Esto garantiza que la primera ola de tráfico encuentre los recursos más costosos ya en memoria.

### 2. Bloqueo Estricto de `DISABLE_CACHE` en Producción
En [env.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/config/env.ts), `DISABLE_CACHE` está tipado con Zod y protegido por un `refine`:
```ts
.refine((data) => !(data.NODE_ENV === 'production' && data.DISABLE_CACHE), {
  message: 'DISABLE_CACHE no puede habilitarse en producción (NODE_ENV=production)',
  path: ['DISABLE_CACHE'],
})
```
Esto impide cualquier intento accidental de desplegar la API sin amortiguación de caché en producción.

### 3. Coalescencia Single-Flight
En los endpoints de mayor concurrencia (`/api/resenas/recientes` y `/api/feed`), las peticiones simultáneas sobre la misma clave comparten una única promesa en vuelo (`inFlightRecientes` e `inFlight`). Si 50 usuarios virtuales solicitan la misma página al mismo milisegundo, la base de datos ejecuta una sola consulta relacional y el resultado se entrega a los 50 clientes.

### 4. Dimensionamiento del Pooler de Conexiones
Para staging y producción en Render:
- El pooler de Supabase debe configurarse con un tamaño de pool de mínimo **30 a 50 conexiones** en modo transacción (`pool_mode=transaction`).
- Se activa `connection_limit` en `DATABASE_URL` para balancear las conexiones entre instancias API y worker.

---

## 🗄️ Auditoría de Migraciones y Detección de Desfase en CI

### 1. Migración del Índice `(es_publica, creado_en DESC)`
Consolidada en [20261017230000_resenas_es_publica_creado_en_index](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/database/prisma/migrations/20261017230000_resenas_es_publica_creado_en_index/migration.sql).

### 2. Migración de `reclamado_en` e Índice en Outbox
Consolidada en [20261018210000_outbox_reclamado_en](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/database/prisma/migrations/20261018210000_outbox_reclamado_en/migration.sql):
```sql
ALTER TABLE "sistema"."outbox_events" ADD COLUMN "reclamado_en" TIMESTAMP(3);
CREATE INDEX "outbox_events_estado_reclamado_en_idx" ON "sistema"."outbox_events"("estado", "reclamado_en");
```

### 3. Verificación en Base Limpia (`verify-clean-migrations.ts`)
El script valida en cada ciclo:
- Aplicación de las **7 migraciones** consecutivas en una base de datos vacía.
- Auditoría estricta de las **45 tablas** en los 5 esquemas relacionales.
- Verificación en `pg_indexes` del índice `resenas_es_publica_creado_en_idx`.
- Verificación en `pg_indexes` del índice `outbox_events_estado_reclamado_en_idx`.
- Destrucción segura y limpieza de la base temporal.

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
3. **Corrida Sin Caché (Prueba de Estrés Raw DB - solo desarrollo):**
   ```bash
   DISABLE_CACHE=true OUTPUT_FILE=tests/load/artillery-report-nocache.json node tests/load/run-artillery.js
   ```
4. **Verificación de migraciones en base limpia:**
   ```bash
   pnpm --filter @nakama/api exec tsx scripts/verify-clean-migrations.ts
   ```
