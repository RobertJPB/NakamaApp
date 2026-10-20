# ADR 0001: Lectura directa desde repositorios en controladores de consulta (Pragmatic CQRS)

## Estado
Aceptado

## Fecha
2026-10-19

## Contexto
En arquitecturas limpias y Domain-Driven Design (DDD) tradicionales, existe una tendencia a exigir que **todas** las interacciones pasen a través de un caso de uso (`UseCase`), sin importar si se trata de una mutación compleja de estado o una consulta de lectura simple (por ejemplo: listar noticias, paginar reseñas de un anime, o consultar recomendaciones).

Esta rigidez introduce:
1. **Proliferación de clases pasantes (Anemic Pass-Through Use Cases)**: Casos de uso de 4 líneas que solo llaman a `repository.find()` y retornan el resultado sin aplicar ninguna regla de negocio, bifurcación condicional ni transacción.
2. **Sobrecarga de mapeo innecesario**: Forzar que las lecturas carguen entidades de dominio completas (con todos sus métodos y estado interno) cuando la vista o el cliente HTTP únicamente necesita un DTO proyectado (ej. `id`, `titulo`, `coverUrl`, `score`).
3. **Fricción innecesaria al optimizar consultas**: La necesidad de paginación por cursor, proyecciones SQL específicas, uniones (`joins`) o agregaciones (`_count`, `_avg`) se vuelve farragosa cuando se encasilla dentro de la interfaz de un agregado de dominio.

## Decisión
Adoptamos una variante pragmática de **CQRS (Command Query Responsibility Segregation)** a nivel de capas:

1. **Camino de Modificación (Commands / Writes)**:
   - **Obligatorio uso de Casos de Uso y Entidades de Dominio**.
   - Toda creación, actualización, eliminación o cambio de estado (`CrearResena`, `ToggleSeguir`, `ResolverReporte`, etc.) **debe** pasar por su Caso de Uso correspondiente, ejecutar las reglas en la Entidad de Dominio (`ResenaEntity`, `SuscripcionEntity`, etc.), emitir eventos de dominio y persistir a través de transacciones o el Unit of Work.
   - Los controladores **nunca** mutan datos invocando directamente los repositorios.

2. **Camino de Consulta (Queries / Reads)**:
   - Se autoriza a los controladores o rutas a invocar directamente métodos de lectura del Repositorio o Servicios de Lectura especializados (ej. `rankingRepo.obtenerTop()`, `noticiaRepo.listarRecientes()`), o mediante casos de uso ligeros de lectura si se requiere orquestación multi-fuente (como Redis + DB).
   - Las consultas pueden retornar DTOs planos, proyecciones directas de Prisma optimizadas con `select: { ... }`, sin la obligación de hidratar Entidades de Dominio completas.

## Consecuencias

### Positivas
- **Menos código redundante (Boilerplate)**: Se eliminan decenas de clases pasantes cuyo único fin era envolver una llamada a un repositorio.
- **Mejor rendimiento en lecturas**: Capacidad de usar proyecciones selectivas de Prisma (`select`), agregaciones eficientes de SQL y caching directo (Redis) sin overhead de hidratación y deshidratación de entidades.
- **Claridad de intenciones**: Los desarrolladores saben inmediatamente que el código que reside en `application/usecases/` contiene lógica de negocio crítica, mientras que las lecturas son tratadas como canales de entrega optimizados.

### Negativas / Mitigaciones
- *Riesgo*: Un desarrollador podría intentar meter lógica de mutación o reglas de negocio dentro de un controlador de lectura.
  - *Mitigación*: Se prohíbe explícitamente mutar estado fuera de los casos de uso. Las revisiones de código, linter y tests de arquitectura (`dependency-cruiser`) aseguran que las rutas y controladores solo llamen a métodos de consulta en repositorios, y reserven las mutaciones para los casos de uso.
