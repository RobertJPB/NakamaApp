# Architecture Decision Records (ADRs) - Nakama Project

Este directorio contiene el registro histórico y justificación de las decisiones de diseño y arquitectura tomadas en el proyecto Nakama. Seguimos el formato estándar de **Architecture Decision Records (ADR)** propuesto por Michael Nygard.

## Estado de los ADRs
- **Propuesto**: En discusión o revisión.
- **Aceptado**: Decisión adoptada e implementada en el código base.
- **Superado**: Reemplazado por un ADR posterior.
- **Rechazado**: Evaluado pero no adoptado.

## Índice de Decisiones

| ADR | Título | Estado | Fecha |
|---|---|---|---|
| [ADR-0001](./0001-direct-repository-read-queries.md) | Lectura directa desde repositorios en controladores de consulta (Pragmatic CQRS) | Aceptado | 2026-10-19 |
| [ADR-0002](./0002-rich-domain-entities-and-value-objects.md) | Modelado de Dominio Rico (Rich Domain Entities) y Value Objects frente al Modelo Anémico | Aceptado | 2026-10-19 |
| [ADR-0003](./0003-concurrency-idempotency-social-actions.md) | Concurrencia e idempotencia en acciones sociales mediante restricciones de unicidad de base de datos | Aceptado | 2026-10-19 |
| [ADR-0004](./0004-transactional-outbox-and-circuit-breakers.md) | Patrón Transactional Outbox y Circuit Breaker para resiliencia con servicios externos | Aceptado | 2026-10-19 |
| [ADR-0005](./0005-multi-tier-testing-strategy.md) | Estrategia de testing multicapa: dominio aislado vs tests de integración de repositorios con BD real | Aceptado | 2026-10-19 |
