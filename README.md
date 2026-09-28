# Nakama Project

Nakama es una plataforma social para entusiastas del anime y el manga. Permite a los usuarios llevar un registro de lo que han visto/leído, interactuar con otros usuarios y descubrir nuevas obras.

## Arquitectura

El proyecto es un monorepo gestionado con pnpm y está dividido en tres paquetes principales:

- `api/`: Backend construido con Express.js, usando TypeScript y una Clean Architecture (Domain, Application, Infrastructure, Presentation). Utiliza Prisma como ORM con PostgreSQL.
- `web/`: Frontend construido con React (Vite) y TypeScript.
- `packages/shared`: Tipos e interfaces compartidas entre el frontend y el backend.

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
