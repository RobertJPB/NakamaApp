# ADR 0003: Concurrencia e idempotencia en acciones sociales mediante restricciones de unicidad de base de datos

## Estado
Aceptado

## Fecha
2026-10-19

## Contexto
En una plataforma social como Nakama, ciertas operaciones sufren de alta concurrencia o múltiples peticiones simultáneas del mismo cliente:
- Dar/quitar Like a una reseña o publicación.
- Seguir o dejar de seguir a un usuario.
- Agregar un anime a una lista o colección.
- Unirse como colaborador a una lista compartida.

El enfoque ingenuo consiste en realizar un patrón **Read-Before-Write**:
1. Consultar si el registro existe en la base de datos (`SELECT`).
2. Si existe, no hacer nada o retornar error; si no existe, insertar (`INSERT`).

Bajo condiciones de tráfico concurrente o doble clic del usuario, dos peticiones concurrentes pasan la verificación de lectura al mismo tiempo y ambas intentan insertar, provocando o bien duplicados indeseados o bien fallos no controlados del servidor (500 Internal Server Error).

## Decisión
Delegar la garantía de atomicidad e idempotencia al motor relacional de base de datos (PostgreSQL a través de Prisma) mediante:

1. **Restricciones de Unicidad Compuestas (`@@unique`)**:
   - Tablas de unión como `ResenaLike (resenaId, usuarioId)`, `UsuarioSeguidor (seguidorId, seguidoId)`, `ListaAnime (listaId, animeId)` y `ColaboradorLista (listaId, usuarioId)` poseen claves compuestas únicas estrictas.

2. **Manejo Controlado de Violaciones de Unicidad (`P2002`)**:
   - En operaciones de creación o toggle, en lugar de utilizar bloqueos distribuidos pesados (Distributed Locks en Redis) o transacciones serializables costosas, se intenta la inserción directa.
   - Si Prisma arroja el código de error `P2002` (Unique constraint failed), el repositorio o caso de uso lo intercepta de manera determinista, tratándolo como una operación idempotente exitosa o retornando un conflicto semántico controlado (`ConflictDomainError`).

3. **Operaciones Atómicas de Decremento e Incremento**:
   - Los contadores agregados (ej. `likesCount`, `seguidoresCount`, `totalAnimes`) se actualizan atómicamente utilizando la sintaxis `{ increment: 1 }` o `{ decrement: 1 }` de Prisma dentro de una transacción `prisma.$transaction`, previniendo condiciones de carrera de lectura-modificación-escritura.

## Consecuencias

### Positivas
- **Máximo rendimiento y escalabilidad horizontal**: No hay necesidad de coordinar locks en Redis ni serializar transacciones a nivel de aplicación.
- **Idempotencia robusta**: La base de datos es la fuente de verdad definitiva y garantiza que jamás existirán relaciones duplicadas.
- **Resistencia a reintentos de red**: Los reintentos automáticos de clientes móviles o web no corrompen el estado del sistema.

### Negativas / Mitigaciones
- *Dependencia de dialecto*: El manejo explícito del código `P2002` ata la implementación a Prisma/PostgreSQL. Dado que Prisma es el ORM estándar de infraestructura en Nakama, esta es una decisión intencional de la capa `infrastructure/repositories/`.
