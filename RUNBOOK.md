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

## 🔐 Seguridad y Monitoreo
- Sentry está configurado para _Error Tracking_ y _Profiling_. Revisa los _dashboards_ diarios.
- Cualquier variable de entorno que falte crasheará el servicio inmediatamente en el inicio (gracias a `env.ts` / Zod). Asegúrate de tener todas las variables antes de desplegar.

