# ADR 0005: Estrategia de testing multicapa: dominio aislado vs tests de integración de repositorios con BD real

## Estado
Aceptado

## Fecha
2026-10-19

## Contexto
El backend de Nakama utiliza PostgreSQL mediante Prisma ORM para persistencia, relaciones complejas (listas colaborativas, feeds con joins y ordenamientos compuestos), transacciones interactivas y restricciones de unicidad.

Anteriormente existía un dilema de testing común:
1. **Confiar únicamente en mocks en memoria de Prisma**: Los mocks (`vitest-mock-extended` o stubs de `prisma.findMany`) son rápidos, pero **no** prueban el comportamiento real del motor SQL: no validan restricciones de clave foránea, triggers, sintaxis de `_count`, semántica de `upsert`, ni el comportamiento de códigos de error nativos como `P2002`.
2. **Exigir una base de datos real para cada ejecución de tests unitarios**: Si cada test unitario de un caso de uso o entidad necesitara conectarse a PostgreSQL, el tiempo de ejecución en CI y en local pasaría de segundos a minutos, desincentivando el desarrollo guiado por pruebas (TDD) y ralentizando los commits.

## Decisión
Implementar una **estrategia de testing de dos niveles complementarios**:

1. **Nivel 1: Tests Unitarios y de Dominio (Fast Feedback Loop - In Memory)**:
   - Configuración: `vitest.config.ts` (ejecutado por defecto con `npm test`).
   - Alcance:
     - Reglas de negocio de Entidades de Dominio (`ResenaEntity`, `SuscripcionEntity`, `ReporteEntity`, `ColeccionEntity`, `UsuarioEntity`, `UsuarioLogros`).
     - Value Objects (`Url`, `ContenidoTexto`).
     - Casos de Uso con repositorios in-memory o mocks bien definidos.
     - Circuit Breaker, Outbox Processor y Validaciones Zod.
   - Tiempo de ejecución: **~14 segundos para >290 tests**. Cero dependencias externas.

2. **Nivel 2: Tests de Integración de Repositorios con Base de Datos Real**:
   - Configuración: `vitest.integration.config.ts` (ejecutado con `npm run test:integration`).
   - Ubicación: `src/__tests__/integration/**/*.integration.test.ts`.
   - Alcance:
     - Repositorios reales de Prisma (`PrismaListaRepository`, `PrismaResenaRepository`, `PrismaBibliotecaRepository`).
     - Ciclo de vida CRUD completo, transacciones reales, verificación de aislamiento multi-usuario, restricciones de unicidad e idempotencia.
   - Gating ambiental seguro:
     - Los tests se ejecutan condicionalmente si la variable de entorno `TEST_DATABASE_URL` está presente.
     - Si no se detecta la variable, los tests emiten un aviso descriptivo y se omiten (`describe.skip`), permitiendo que el pipeline estándar de CI siga siendo verde y flexible.

## Consecuencias

### Positivas
- **Velocidad sin comprometer confiabilidad**: El desarrollador obtiene retroalimentación inmediata en local mientras programa, pero cuenta con una suite rigurosa que prueba las consultas SQL reales contra PostgreSQL.
- **Detección temprana de incompatibilidades de Prisma**: Se atrapan desajustes en esquemas de migración o diferencias de dialectos relacionales antes de llegar a entornos de staging/producción.
- **Portabilidad**: El repositorio puede compilarse y testearse en cualquier entorno ligero o contenedor efímero sin obligar a provisionar bases de datos pesadas a menos que se requiera la suite de integración.
