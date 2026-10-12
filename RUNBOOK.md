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

## 🔐 Seguridad y Monitoreo
- Sentry está configurado para _Error Tracking_ y _Profiling_. Revisa los _dashboards_ diarios.
- Cualquier variable de entorno que falte crasheará el servicio inmediatamente en el inicio (gracias a `env.ts` / Zod). Asegúrate de tener todas las variables antes de desplegar.
