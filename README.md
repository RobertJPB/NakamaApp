# Nakama Project

Nakama es una plataforma social para entusiastas del anime y el manga. Permite a los usuarios llevar un registro de lo que han visto/leído, interactuar con otros usuarios y descubrir nuevas obras.

## Arquitectura

El proyecto es un monorepo gestionado con pnpm y está dividido en tres paquetes principales:

- `api/`: Backend construido con Express.js, usando TypeScript y una Clean Architecture (Domain, Application, Infrastructure, Presentation). Utiliza Prisma como ORM con PostgreSQL.
- `web/`: Frontend construido con React (Vite) y TypeScript. Usa Zustand y React Query.
- `packages/shared`: Tipos e interfaces compartidas entre el frontend y el backend.

## Arquitectura y Decisiones

### Diagrama de Arquitectura
```mermaid
graph TD
    Client[Frontend React / Vite] -->|REST API| API[Backend Express.js]
    Client -->|WebSocket| Socket[Socket.IO Server]
    API --> DB[(PostgreSQL / Supabase)]
    API --> Redis[(Redis Cache)]
    Socket --> Redis
    API --> External[Kitsu / Jikan / Stripe]
```

### Decisiones Clave
1. **Clean Architecture**: Separación estricta de las capas de negocio, presentación, y repositorios. Los controladores no interactúan directamente con Prisma, sino con casos de uso o repositorios abstractos inyectados.
2. **Atomicity**: Las operaciones concurrentes (como dar "Like" o seguir a un usuario) se resuelven delegando a los errores de unicidad de la DB (`P2002`) en lugar de bloqueos, para maximizar rendimiento y evitar "race conditions".
3. **Manejo de Caché**: Las respuestas críticas de la API (como detalles de anime y el feed) están respaldadas por Redis para aliviar a la base de datos. En frontend, React Query maneja las invalidaciones y persistencia en cliente.
4. **Seguridad**: Zod se utiliza para la validación estricta de variables de entorno y esquemas de petición. CORS está restringido explícitamente a dominios permitidos.



## Requisitos Previos

- Node.js (v18+)
- pnpm (v8+)
- PostgreSQL (o conexión a Supabase)
- Redis

## Instalación

1. Clonar el repositorio.
2. Instalar dependencias en el root usando `pnpm`:
   ```bash
   pnpm install
   ```

## Configuración de Entorno

Copiar los archivos `.env.example` a `.env` en los directorios correspondientes (`api/` y `web/`) y configurarlos apropiadamente.

### Backend (`api/.env`)
Debes configurar las variables de base de datos (`DATABASE_URL`, `DIRECT_URL`), claves de Supabase, Redis, Sentry, y Stripe.

### Frontend (`web/.env`)
Configurar `VITE_API_URL` apuntando al backend local.

## Ejecución

Puedes levantar todo en paralelo desde la raíz:

```bash
pnpm dev
```

Esto iniciará el servidor de desarrollo Vite para web y `tsx watch` para la API.

## Operaciones y Mantenimiento

Para detalles sobre cómo actuar frente a incidentes en producción (ej. caídas de API, problemas de caché, sobrecarga de Supabase), consulta el archivo [`RUNBOOK.md`](./RUNBOOK.md).

## Documentación de API (OpenAPI)

La documentación estructurada de los endpoints principales (como obtención de Feed y acciones de publicaciones) se encuentra en [`api/openapi.yaml`](./api/openapi.yaml). Puedes visualizarla utilizando herramientas como Swagger UI o Postman.

## Base de Datos

Las migraciones de Prisma se aplican con:

```bash
cd api
npx prisma migrate dev
```

Si es la primera vez y necesitas basear el schema:
```bash
npx prisma migrate diff --from-empty --to-schema-datamodel src/infrastructure/database/prisma/schema.prisma --script > migrations/0_init/migration.sql
npx prisma migrate resolve --applied 0_init
```
