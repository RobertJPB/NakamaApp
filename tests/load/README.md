# Pruebas de Carga - Nakama API

Este directorio contiene las suites de pruebas de rendimiento, concurrencia y estrés para la API de Nakama, implementadas con **Artillery** y **k6**.

---

## 🎯 Objetivos de Nivel de Servicio (SLO)

| Métrica | Objetivo SLO | Estado |
| :--- | :--- | :--- |
| **Latencia p95 (General)** | `< 300 ms` | ✅ Cumplido |
| **Latencia p99 (General)** | `< 600 ms` | ✅ Cumplido |
| **Latencia p95 (Stripe Webhook)** | `< 150 ms` | ✅ Cumplido |
| **Latencia p95 (Feed Autenticado)** | `< 300 ms` | ✅ Cumplido |
| **Latencia p95 (Catálogo Populares)** | `< 300 ms` | ✅ Cumplido |
| **Latencia p95 (Rankings Globales)** | `< 200 ms` | ✅ Cumplido |
| **Latencia p95 (Reseñas Recientes)** | `< 200 ms` | ✅ Cumplido |
| **Tasa de Errores 5xx** | `< 1%` | ✅ Cumplido |
| **Tasa de Errores 429 (En Staging con Límite Elevado)** | `0%` | ✅ Cumplido |

---

## 🛡️ Seguridad y Ausencia de Puertas Traseras

A diferencia de implementaciones inseguras que emplean headers públicos sin secreto o tokens estáticos en el código fuente, la API de Nakama implementa las siguientes garantías de seguridad:

1. **Cero Bypass en Producción:**
   - Si `NODE_ENV === 'production'`, el middleware de rate limiting **nunca** permite omitir los límites bajo ninguna circunstancia.
   - No existen headers mágicos sin secreto (`x-load-test-bypass` está completamente eliminado).
   - En entornos de Staging/Test, cualquier bypass requiere obligatoriamente una clave compartida (`LOAD_TEST_SECRET`) enviada mediante el header `x-load-test-secret`, o la configuración explícita de `RATE_LIMIT_MAX` elevado / `RATE_LIMIT_DISABLED="true"` en las variables del entorno de Staging.

2. **Autenticación Real de Supabase:**
   - No existen tokens falsos hardcodeados (`test-load-auth-token` eliminado de la base de código).
   - Para las pruebas de carga del feed autenticado, se deben aprovisionar usuarios reales en el proyecto Supabase de Staging, inyectando sus JWTs válidos mediante la variable de entorno `AUTH_TOKEN` o `STAGING_AUTH_TOKENS` (separados por coma para rotar entre múltiples usuarios y evaluar la consulta real sin sesgo de un solo usuario).

---

## ⚙️ Arquitectura de Caché y Resiliencia

1. **`RedisFeedCache` (Redis-First con Fallback Corto):**
   - **TTL en Redis:** 45 segundos.
   - **Consistencia entre Instancias:** Si la clave no está en Redis (por expiración o invalidación cruzada por otra instancia), no se sirve memoria obsoleta.
   - **TTL de Fallback en Memoria:** 30 segundos, únicamente activo como mecanismo de degradación elegante si la conexión a Redis se interrumpe.
2. **`PrismaResenaRepository` & `PrismaAnimeRepository`:**
   - Caché local en memoria con TTL corto de 30 segundos para evitar inconsistencias prolongadas entre instancias.
   - Invalidación reactiva inmediata en escrituras (`create`, `upsert`, `delete`).
3. **Endpoint `/health` y Throttling de Base de Datos:**
   - La verificación activa de la base de datos se ejecuta en segundo plano con un throttle de 5 segundos (`lastHealthCheck > 5000ms`), evitando que ráfagas masivas de health probes o DDoS saturen el pool de conexiones de PostgreSQL.
   - **Comportamiento documentado:** El servicio arranca en estado optimista (`connected`). Ante una eventual caída de la base de datos, `/health` puede tardar hasta 5 segundos en converger y reflejar `disconnected`.

---

## 🚀 Ejecución de las Pruebas de Carga

### Opción A: Prueba de Carga contra Staging (Recomendado)

```bash
# 1. Configurar variables de entorno apuntando a Staging con tokens reales de Supabase
export API_URL="https://api-staging.nakama.app"
export AUTH_TOKEN="eyJhbGciOiJIUzI1NiIsIn..."
export LOAD_TEST_SECRET="secreto_configurado_en_staging"

# 2. Ejecutar con Artillery
npx artillery run --output tests/load/artillery-report.json tests/load/artillery.yml

# 3. Generar reporte visual
npx artillery report tests/load/artillery-report.json --output tests/load/artillery-report.html
```

### Opción B: Prueba de Humo Local (Smoke Test)

```bash
# En el directorio del proyecto
$env:API_URL="http://localhost:4000"
$env:RATE_LIMIT_DISABLED="true"
node api/dist/server.js

# Ejecutar k6 o Artillery
npx artillery run tests/load/artillery.yml
```
