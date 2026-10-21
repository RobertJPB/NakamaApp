# Nakama Runbook (Operaciones y Mantenimiento)

Este documento describe los procedimientos de emergencia y mantenimiento para mantener la plataforma Nakama operativa en producción.

## 🌐 Arquitectura de Despliegue (Fuentes de Verdad)

- **API Backend & WebSockets**: Desplegado en **Render** (`render.yaml`, Node.js Web Service con HTTP + WebSocket).
- **Frontend Web SPA**: Desplegado en **Vercel** (`web/`, SPA React Vite con integración GitHub).
- **Base de Datos & Auth**: **Supabase** (PostgreSQL gestionado + Auth).
- **Caché & PubSub**: **Redis** (Upstash).
- **Keep-Alive / Monitoreo**: Monitores de uptime externos hacia `https://nakamaapp.onrender.com/health` (no auto-pings internos).

## 🚨 Manejo de Incidentes (Incident Response)

### 1. La API no responde (Timeouts / 502 Bad Gateway)
- **Causa probable:** El worker de node se ha quedado sin memoria, o la base de datos está bloqueando las conexiones.
- **Acciones:**
  1. Revisar los logs en el dashboard de **Render** (`nakama-api`) para identificar errores fatales (`OOM`, `PrismaClientInitializationError`).
  2. Si es problema de DB, verificar el dashboard de Supabase para confirmar picos en el _Connection Pool_.
  3. Reiniciar temporalmente el servicio web en Render.

### 2. Picos de latencia en peticiones de Anime (Kitsu)
- **Causa probable:** Rate limits por parte de la API de Kitsu, o caída de su servicio.
- **Acciones:**
  1. Redis debería estar cacheando el 95% del contenido. Verifica si Redis (Upstash/Elasticache) se ha llenado o tiene políticas de evicción agresivas.
  2. Incrementar el TTL de Redis temporalmente.

### 3. Problemas de Sincronización en el Feed (Redis Pub/Sub)
- **Causa probable:** Desconexión entre Socket.io y Redis.
- **Acciones:**
  1. Revisar si hay errores `ECONNRESET` en los logs del servidor.
  2. Escalar el número de workers si hay sobrecarga de WebSockets.

## 🛠 Tareas de Mantenimiento

### Actualización de Caché de Mangas
Los mangas populares y rankings se sincronizan vía scripts. Si los rankings están desactualizados:
```bash
cd api
pnpm sync:jikan
```

### Limpieza de Sesiones
Si las sesiones o perfiles huérfanos se acumulan:
Se debe planificar la ejecución de las funciones SQL de Supabase (RLS Audit) para limpiar perfiles inactivos.

## 💾 Política de Backups y Recuperación ante Desastres (Disaster Recovery)

### 1. Backups Automatizados de Base de Datos (Supabase)
- **Frecuencia:** Copias de seguridad automáticas diarias administradas por Supabase.
- **Ventana de Retención:** 
  - Plan Pro de Supabase: Retención de 7 días continuos y Point-In-Time Recovery (PITR).
  - Alertas de facturación: Si un proyecto entra en periodo de gracia o suspensión por falta de pago, Supabase mantiene los datos durante un plazo limitado (habitualmente hasta fin del ciclo o 30 días antes del borrado físico). Es imperativo no permitir la pausa o purga del proyecto.
- **Restauración desde el Dashboard de Supabase:**
  1. Ir a **Project Settings** > **Database** > **Backups**.
  2. Seleccionar el snapshot o timestamp objetivo.
  3. Confirmar la restauración (durante el proceso, el servicio web en Render debe colocarse en mantenimiento o pausarse temporalmente para evitar escrituras concurrentes).

### 2. Backups Manuales y Procedimiento de Restauración desde CSV
En caso de migración forzada, base vacía o caída de infraestructura donde se disponga de volcados en formato CSV (p. ej. carpeta `nakamacsv/` exportada desde el Table Editor o `pg_dump`):

- **Script automatizado de recuperación:** `api/scripts/restore-from-csv.ts`.
- **Ejecución del restore:**
  ```bash
  cd api
  # Ejecutar pasando la ruta absoluta o relativa de la carpeta CSV (ej. ./backups/nakamacsv)
  npx tsx scripts/restore-from-csv.ts "/ruta/hacia/backups/nakamacsv"
  ```
- **Orden de inserción estricto (integridad referencial):**
  1. `animes` (catálogo base referenciado por listas y reseñas)
  2. `usuarios` (cuentas, preferencias, banners y avatares)
  3. `columnas_biblioteca` (columnas Kanban de usuarios)
  4. `listas` (animes asociados a estados y columnas de biblioteca)
  5. `resenas` y votos (opiniones y calificaciones de animes)
  6. `seguidores` y `bloqueos` (grafo social de usuarios)
  7. `comunidades` y `comunidades_miembros`
  8. `publicaciones`, `comentarios`, `encuestas`
  9. `notificaciones` y `recordatorios`
  10. `noticias`
- **Pasos post-restauración:**
  ```bash
  # 1. Asegurar esquema actualizado
  pnpm db:deploy
  # 2. Ejecutar suite de pruebas de regresión
  pnpm test
  ```

### 3. Despliegue de Migraciones en Base de Datos Vacía (Clean Database Bootstrap)
Para aprovisionar una base de datos PostgreSQL completamente limpia (Postgres local en Docker, nueva instancia en Render o nuevo proyecto de Supabase):

1. **Variables Requeridas:**
   Configurar `DATABASE_URL` y `DIRECT_URL` (puerto directo 5432 para DDL sin pasar por connection poolers en modo transacción).
2. **Ejecutar Despliegue de Migraciones:**
   ```bash
   cd api
   pnpm db:deploy
   # Equivalente a: prisma migrate deploy
   ```
3. **Secuencia de Migraciones Aplicadas:**
   - `0_init`: Inicializa los esquemas PostgreSQL (`catalogo`, `comunidad`, `contenido`, `sistema`, `social`), extensiones (`uuid-ossp`, `pgcrypto`) y todas las tablas base con sus claves foráneas.
   - `20241003160000_bloqueos_y_baneos`: Agrega tablas de bloqueos entre usuarios y moderación.
   - `20261008120000_suscripciones_y_webhook_events`: Crea la tabla `suscripciones` (con soporte para planes y estado), la tabla de idempotencia `eventos_webhook_procesados`, y realiza un backfill seguro de `stripe_customer_id` antes de cualquier modificación de columnas.
   - `20261014160000_outbox_events`: Crea la tabla de eventos transaccionales Outbox (`sistema.eventos_outbox`) con índices para publicación asíncrona garantizada.
4. **Verificación de Estado:**
   ```bash
   pnpm --filter @nakama/api exec prisma migrate status
   # Salida esperada: Database schema is up to date! (4 migrations applied)
   ```

## 🛡️ CI Gates, Protección de Rama y Despliegue Controlado

Para garantizar que ningún código defectuoso o regresión de base de datos se despliegue a producción, el flujo de entrega continua está estrictamente protegido:

### 1. Protección de la Rama `main` en GitHub
En la configuración del repositorio (**Settings > Branches > Branch protection rules**):
- **Rama objetivo:** `main`
- **Opciones obligatorias:**
  1. ☑️ **Require a pull request before merging** (mínimo 1 aprobación).
  2. ☑️ **Require status checks to pass before merging**:
     - `Type check` (Job: `check`)
     - `Migrations drift` (Job: `migrations`)
     - `Integration Tests (Real DB)` (Job: `integration`)
  3. ☑️ **Require branches to be up to date before merging**.
  4. ☑️ **Do not allow bypassing the above settings**.

### 2. Configuración en Render y Vercel
- **Render (`render.yaml`):**
  - Los servicios `nakama-api` y `nakama-worker` tienen `autoDeploy: false`.
  - El despliegue a producción se realiza exclusivamente vía Deploy Hooks (`RENDER_DEPLOY_HOOK_URL` y `RENDER_WORKER_DEPLOY_HOOK_URL`) invocados desde el job `deploy-production` en GitHub Actions, el cual depende de que los 3 jobs anteriores hayan sido exitosos (`needs: [check, migrations, integration]`).
  - Alternativa en Dashboard: en **Service Settings > Build & Deploy**, marcar **"Wait for commit status checks to pass"**.
- **Vercel (Frontend):**
  - En **Project Settings > Git > Deployment Protection**, habilitar **"Wait for status checks to complete before deploying"** o configurar `VERCEL_DEPLOY_HOOK_URL` en los secretos de GitHub Actions.

---

## ⚙️ Worker Desacoplado en Render (`nakama-worker`)

- **Rol operativo:** Ejecuta de forma aislada las tareas de fondo para que la API web pueda escalar horizontalmente sin duplicar crons ni competir por recursos de CPU/I/O:
  1. **Procesador Outbox (`OutboxProcessorJob`):** Reclama lotes de eventos pendientes (`sistema.eventos_outbox`), despacha notificaciones y reintenta con backoff exponencial.
  2. **Cron Jobs programados:**
     - Limpieza de usuarios huérfanos / cuentas pendientes de borrado.
     - Sincronización de catálogos y ranking de temporadas.
- **Comprobación de salud del worker:**
  - En Render Dashboard, filtrar logs por: `[OutboxProcessorJob]` y `[Cron]`.
  - Verificar que no existan eventos atascados en estado de error prolongado.

---

## 🔔 Monitoreo y Alertas sobre `/health`

- **Endpoint de diagnóstico:** `https://nakamaapp.onrender.com/health`
  - Responde `200 OK` si el proceso Node.js y la conexión a PostgreSQL (`SELECT 1`) están saludables.
- **Configuración de Uptime Monitor (BetterStack / UptimeRobot / Cronitor):**
  1. **URL a monitorear:** `https://nakamaapp.onrender.com/health` (y réplica para staging).
  2. **Frecuencia:** Cada 60 segundos.
  3. **Timeout de alerta:** 5000 ms.
  4. **Condición de incidente:** Cualquier respuesta HTTP != 200 o fallo de conexión consecutivo durante 2 verificaciones.
  5. **Canales de escalado:**
     - Webhook directo a canal `#alertas-produccion` en Discord / Slack.
     - Notificación PagerDuty / SMS al desarrollador de guardia.

---

## 🧪 Simulacro Periódico de Restauración (Disaster Recovery Drill)

Se debe ejecutar un simulacro de recuperación cada 3 a 6 meses:

1. **Aprovisionar base de datos efímera:**
   ```bash
   docker run --name nakama-dr-drill -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=drill -p 5439:5432 -d postgres:16
   ```
2. **Aplicar migraciones completas:**
   ```bash
   cd api
   DATABASE_URL="postgresql://postgres:postgres@localhost:5439/drill" pnpm exec prisma migrate deploy
   ```
3. **Restaurar el último backup:**
   ```bash
   npx tsx scripts/restore-from-csv.ts "./backups/ultimo-snapshot"
   ```
4. **Validar consistencia con la suite de integración:**
   ```bash
   TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5439/drill" pnpm test:integration
   ```
5. **Verificar que 100% de los tests de integración pasen contra la base restaurada.**

---

## ⚖️ Aspectos Legales y Cumplimiento Normativo (Compliance)

1. **Derecho al Olvido (RGPD / GDPR):**
   - Implementado en el caso de uso `EliminarCuenta`: borra en cascada referencias de usuario, desvincula reseñas, anonimiza relaciones y ejecuta la eliminación definitiva de la cuenta en Supabase Auth (`auth.admin.deleteUser`).
2. **Términos de Servicio y Privacidad:**
   - Publicados y accesibles en el pie de página de la aplicación web.
   - Las cookies de sesión y tokens JWT se almacenan en almacenamiento local/cookies seguras con directivas `SameSite=Strict; Secure`.
3. **Uso de Metadatos de Terceros:**
   - La sincronización con Jikan y Kitsu respeta los encabezados de Rate Limit (1 segundo entre peticiones) y se utiliza con fines informativos comunitarios no comerciales.

---

## 🛑 Procedimiento de Emergencia: Interruptores en Caliente (Kill Switches)

Nakama cuenta con interruptores de emergencia que permiten aislar componentes comprometidos o pausar funcionalidades críticas sin necesidad de realizar un despliegue o reinicio de los servicios.

### 1. Funcionalidades Controlables
- `REGISTRO`: Pausa la creación de nuevos usuarios en la base de datos de Nakama.
- `RESENAS`: Pausa la creación y edición de reseñas de anime.
- `COMUNIDADES`: Pausa la creación de comunidades, membresías y publicaciones comunitarias.

### 2. Modificación en Tiempo Real vía API (Admin)
Los administradores pueden activar o desactivar interruptores de inmediato enviando una petición HTTP autenticada con token con rol `ADMIN`:

- **Consultar estado actual:**
  ```bash
  curl -X GET "https://nakamaapp.onrender.com/api/admin/kill-switches" \
    -H "Authorization: Bearer <ADMIN_JWT_TOKEN>"
  ```
- **Desactivar el registro de usuarios:**
  ```bash
  curl -X PATCH "https://nakamaapp.onrender.com/api/admin/kill-switches" \
    -H "Authorization: Bearer <ADMIN_JWT_TOKEN>" \
    -H "Content-Type: application/json" \
    -d '{"feature": "REGISTRO", "enabled": false}'
  ```

### 3. Fallback por Variables de Entorno (Render Dashboard)
Si la base de datos o la API administrativa no están accesibles, los interruptores pueden forzarse en las variables de entorno del servicio en Render:
- `KILLSWITCH_DISABLE_REGISTRO="true"`
- `KILLSWITCH_DISABLE_RESENAS="true"`
- `KILLSWITCH_DISABLE_COMUNIDADES="true"`

### 4. Mitigación de Ataques Directos contra Supabase Auth
> [!IMPORTANT]
> **Superficie de Ataque Supabase Auth vs. Backend Nakama:**
> El kill switch de `REGISTRO` en la API impide la persistencia del usuario en PostgreSQL y rechaza el acceso al sistema con HTTP 503 (`AuthInfraError`). Sin embargo, un atacante que conozca la URL de Supabase y la `anon_key` pública podría intentar llamar directamente al endpoint de Supabase (`/auth/v1/signup`) creando cuentas huérfanas en la tabla interna `auth.users`.
>
> **Acciones inmediatas en caso de flood de registros:**
> 1. Entrar al **Dashboard de Supabase → Authentication → Settings → User Signups**.
> 2. Desmarcar la casilla **"Allow new users to sign up"**. Esto bloquea al 100% la creación de cuentas a nivel del motor de Auth de Supabase en segundos.
> 3. En **Authentication → Attack Protection → CAPTCHA**, asegurarse de que Cloudflare Turnstile esté en modo **Enabled** con la Secret Key configurada.

---

## ⚡ Capacidad, Pool de Conexiones y Connection Limit en Render

Para evitar la saturación del pooler de PostgreSQL (`PgBouncer` en Supabase):
1. **Verificación en Render Dashboard:**
   - En el servicio `nakama-api` y `nakama-worker`, la variable `DATABASE_URL` debe usar la URI del Pooler en modo Transaction (puerto 6543) e incluir obligatoriamente el parámetro de límite de concurrencia:
     ```env
     DATABASE_URL="postgresql://postgres.[ref]:[pass]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=10"
     ```
2. **Impacto:** Con `connection_limit=10`, cada instancia de Node limita sus clientes activos de Prisma a un máximo de 10 conexiones simultáneas, impidiendo el error `FATAL: remaining connection slots are reserved for non-replication superuser connections` durante picos de tráfico.

---

## 🚀 Protocolo de Prueba de Carga contra Staging (Cold Cache & Concurrencia)

Antes de abrir una beta pública, se debe validar el comportamiento del sistema ante arranques en frío o invalidación masiva de caché:

1. **Preparación del Entorno Staging:**
   - Configurar en Render Staging la variable `DISABLE_CACHE="true"` (o enviar cabecera `Cache-Control: no-cache`).
   - Verificar que `TEST_USERS` en `tests/load/.user_tokens.json` contenga tokens de sesión válidos.
2. **Ejecución de Carga con k6:**
   ```bash
   cd tests/load
   # Ejecución progresiva con 50 virtual users concurrentes durante 3 minutos
   k6 run --env API_URL="https://nakama-staging.onrender.com" k6-load-test.js
   ```
3. **Criterios de Éxito del SLO en Staging:**
   - **Tasa de error HTTP 500:** Menor al **0.5%**.
   - **Manejo de saturación:** En caso de contención de CPU o DB, el middleware debe degradar con **HTTP 503** ordenado (`Retry-After: 1`), **nunca con 401** (los fallos de infraestructura no deben cerrar sesiones de usuarios).
   - **Event Loop Lag:** p95 menor a 50 ms en máquina dedicada de Render.

---

## 🔐 Seguridad y Monitoreo
- Sentry está configurado para _Error Tracking_ y _Profiling_ con sanitización de PII (`beforeSend` elimina IPs, cookies y cabeceras de autorización).
- Cualquier variable de entorno que falte crasheará el servicio inmediatamente en el inicio (gracias a `env.ts` / Zod). Asegúrate de tener todas las variables antes de desplegar.


