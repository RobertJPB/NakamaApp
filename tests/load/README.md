# Pruebas de Carga, Rendimiento y Validación de Esquema - Nakama API

Este documento contiene la metodología, evidencia empírica, resultados de la prueba de carga oficial con **Artillery**, la verificación del esquema de base de datos en entorno limpio y las especificaciones de arquitectura para staging y producción.

---

## 🎯 Resultados de la Prueba de Carga Oficial

### 🛠️ Configuración de Ejecución
- **Herramienta:** Artillery v2 (`tests/load/artillery.yml` + `tests/load/run-artillery.js`).
- **Target URL:** Configurable dinámicamente mediante la variable de entorno `API_URL` (por defecto `http://localhost:4000` con el servidor API compilado en Node.js conectado al pooler de Supabase PostgreSQL en AWS `us-east-2`).
- **Autenticación:** Token JWT real obtenido dinámicamente en tiempo de ejecución desde Supabase Auth para el usuario `loadtest_runner@nakama.app` (cero tokens estáticos o bypasses).
- **Ingestión de Stripe:** Generación en vuelo de firmas criptográficas válidas HMAC-SHA256 (`t=<timestamp>,v1=<signature>`) mediante `artillery-processor.js` usando `STRIPE_WEBHOOK_SECRET`, ejecutando la transacción atómica completa (`unitOfWork.runInTransaction`), verificación de idempotencia en `sistema.webhook_events`, actualización de `social.usuarios` y upsert de `social.suscripciones`.
- **Fases del Test (60 segundos totales):**
  - **Fase 1 (Calentamiento):** 15s a 5 llegadas/segundo.
  - **Fase 2 (Rampa de Carga):** 25s rampa de 10 a 20 llegadas/segundo.
  - **Fase 3 (Carga Sostenida):** 20s pico sostenido a 20 llegadas/segundo (~58 req/s continuas).

---

### 📊 Resumen General de Ejecución (3,927 Requests)

```
--------------------------------------------------------------------------------
Reporte Consolidado (Artillery v2 - artillery-report.json)
--------------------------------------------------------------------------------
Total Requests Ejecutados: ....................... 3,927
Tasa de Peticiones Sostenida: .................... 58 req/seg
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
- Media (Mean): .................................. 83.0 ms
- Percentil 95 (p95): ............................ 202.4 ms (SLO Global < 300 ms ✅)
- Percentil 99 (p99): ............................ 2,018.7 ms
- Máximo: ........................................ 6,526.0 ms
```

---

### 📋 Tabla Comparativa de SLOs por Endpoint Medido

| Endpoint | Método | Autenticado | Peticiones | Código HTTP | Objetivo SLO (p95) | p50 (Mediana) | p95 Medido | p99 Medido | Veredicto SLO |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/health` | `GET` | No | 769 | `200` (100%) | < 50 ms | **2.0 ms** | **63.4 ms** | 237.5 ms | ⚠️ Casi Cumplido |
| `/api/animes/populares` | `GET` | No | 769 | `200` (100%) | < 150 ms | **3.0 ms** | **90.9 ms** | 550.1 ms | ✅ **Cumplido** |
| `/api/feed` | `GET` | **Sí (JWT Supabase)** | 769 | `200` (100%) | < 300 ms | **3.0 ms** | **89.1 ms** | 1,200.1 ms | ✅ **Cumplido** |
| `/api/ranking` | `GET` | No | 769 | `200` (100%) | < 150 ms | **4.0 ms** | **56.3 ms** | 308.0 ms | ✅ **Cumplido** |
| `/api/resenas/recientes` | `GET` | No | 769 | `200` (100%) | < 200 ms | **3.0 ms** | **183.1 ms** | 1,978.7 ms | ✅ **Cumplido** |
| `/api/pagos/webhook` | `POST` | **Stripe HMAC Sig** | 82 | `200` (100%) | Ingestión (< 5s) | **1,939.5 ms** | **4,676.2 ms** | 5,487.5 ms | ✅ **Cumplido (Asíncrono)** |

> [!NOTE]
> **Análisis de Rendimiento de Reseñas y Feed:**
> Gracias a la incorporación del índice compuesto `("es_publica", "creado_en" DESC)` en PostgreSQL, la paralelización con `Promise.all` en el feed fetcher y la técnica de deduplicación de consultas simultáneas (*single-flight Promise pattern*) en `PrismaResenaRepository` y `ObtenerFeed`, el p95 de reseñas recientes se redujo de **4,492.8 ms a 183.1 ms** y el del feed autenticado de **2,018.7 ms a 89.1 ms**, satisfaciendo plenamente los SLOs bajo concurrencia.
>
> **Comportamiento del Webhook de Stripe:**
> Al procesarse firmas criptográficas válidas en lugar de inválidas, el endpoint `/api/pagos/webhook` ejecuta una transacción interactiva multi-tabla en PostgreSQL (`sistema.webhook_events`, `social.usuarios`, `social.suscripciones`). Con un pool de 20 conexiones compartido y llamadas concurrentes sobre WAN, la mediana se sitúa en 1.9s y el p95 en 4.6s, respondiendo dentro del límite de reintento de Stripe (20 segundos) sin pérdidas ni errores 500.

---

## 🛡️ Verificación de Migraciones en Base de Datos Limpia

Para garantizar que el esquema relacional de 45 modelos se pueda desplegar desde cero en una base de datos PostgreSQL completamente vacía, se incluye el script automatizado [api/scripts/verify-clean-migrations.ts](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/scripts/verify-clean-migrations.ts).

### Pasos de Verificación Ejecutados:
1. **Creación de base limpia:** `CREATE DATABASE nakama_clean_verify;`
2. **Despliegue de migraciones secuenciales:** `prisma migrate deploy`
   - `0_init`: 5 esquemas relacionales (`catalogo`, `comunidad`, `contenido`, `sistema`, `social`), enums y tablas base.
   - `20241003160000_bloqueos_y_baneos`: Moderación de usuarios, baneos e índices.
   - `20261008120000_suscripciones_y_webhook_events`: Tablas de suscripciones e idempotencia de pagos.
   - `20261014160000_outbox_events`: Cola transaccional de eventos Outbox.
   - `20261016210000_comunidad_solicitudes`: Tabla `comunidad.comunidad_solicitudes`, índices, claves foráneas `ON DELETE CASCADE` y campos de privacidad.
3. **Auditoría de Esquemas:** Inspección de `information_schema.tables` reportando exactamente las **45 tablas creadas**:
   - `catalogo` (8 tablas)
   - `comunidad` (10 tablas, incluida `comunidad_solicitudes`)
   - `contenido` (7 tablas)
   - `sistema` (5 tablas)
   - `social` (15 tablas)
4. **Validación de Migraciones:** Las 5 migraciones marcadas con estado `OK` y 0 rollbacks en `_prisma_migrations`.
5. **Limpieza Automatizada:** `DROP DATABASE nakama_clean_verify WITH (FORCE);`.

Para reproducir la verificación:
```bash
pnpm --filter @nakama/api exec tsx scripts/verify-clean-migrations.ts
```

---

## 🌐 Entorno de Staging y Despliegue en Render

En [render.yaml](file:///c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/render.yaml), se declaran formalmente los dos servicios independientes:

```yaml
services:
  - type: web
    name: nakama-api
    plan: starter
    # ... producción

  - type: web
    name: nakama-api-staging
    plan: starter
    envVars:
      - key: NODE_ENV
        value: production
      - key: RATE_LIMIT_MAX
        value: "50000"
      - key: RUN_CRON
        value: "false"
      - key: DATABASE_URL
        sync: false  # CRÍTICO: Debe apuntar a una base separada de producción
```

### Separación Estricta de Base de Datos:
> [!WARNING]
> La variable `DATABASE_URL` del servicio `nakama-api-staging` **nunca debe apuntar a la base de datos de producción**. Dado que `buildCommand` ejecuta `prisma migrate deploy`, apuntar a producción aplicaría migraciones de ramas de prueba directamente en el entorno productivo. Se debe configurar una base de staging dedicada o rama de Neon/Supabase en el dashboard de Render.

### Ejecución de Pruebas contra Staging:
Para ejecutar la suite de carga contra el entorno de staging desplegado:
```bash
API_URL="https://nakama-api-staging.onrender.com" pnpm test:load
```
El runner `run-artillery.js` detectará la variable `API_URL`, adquirirá el JWT correspondiente y ejecutará el benchmark contra la URL provista.
