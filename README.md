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

### Decisiones Clave y ADRs
Para un desglose detallado de las decisiones de diseño arquitectónico y sus compensaciones (trade-offs), consulta los [Architecture Decision Records (ADRs)](./docs/adr/README.md):
- [ADR-0001: Lectura directa desde repositorios en controladores de consulta (Pragmatic CQRS)](./docs/adr/0001-direct-repository-read-queries.md)
- [ADR-0002: Modelado de Dominio Rico y Value Objects frente al Modelo Anémico](./docs/adr/0002-rich-domain-entities-and-value-objects.md)
- [ADR-0003: Concurrencia e idempotencia en acciones sociales](./docs/adr/0003-concurrency-idempotency-social-actions.md)
- [ADR-0004: Patrón Transactional Outbox y Circuit Breakers](./docs/adr/0004-transactional-outbox-and-circuit-breakers.md)
- [ADR-0005: Estrategia de testing multicapa (unitario vs integración con BD real)](./docs/adr/0005-multi-tier-testing-strategy.md)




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
