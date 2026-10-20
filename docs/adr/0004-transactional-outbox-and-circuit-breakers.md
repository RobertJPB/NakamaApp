# ADR 0004: Patrón Transactional Outbox y Circuit Breaker para resiliencia con servicios externos

## Estado
Aceptado

## Fecha
2026-10-19

## Contexto
Nakama interactúa frecuentemente con servicios externos de terceros y procesamiento asíncrono:
- Catálogos de anime y manga externos (Kitsu, Jikan / MyAnimeList).
- Pasarela de pagos (Stripe Webhooks y Checkout).
- Notificaciones en tiempo real (Socket.IO, Push notifications, correos transaccionales).

Dos problemas críticos surgieron históricamente:
1. **Falta de atomicidad en eventos (Dual-Write Problem)**: Si se guarda una reseña en la base de datos y luego falla el envío del evento de notificación (por caída momentánea del bus o de la red), la base de datos queda actualizada pero los suscriptores jamás se enteran. Si se invierte el orden, se envían eventos de registros que finalmente fallaron al persistirse.
2. **Cascada de fallos por APIs externas degradadas**: Si la API de Kitsu o Jikan presenta alta latencia o devuelve errores 500 continuos, los hilos de Node.js se bloquean esperando timeouts, agotando el pool de conexiones y degradando toda la API de Nakama.

## Decisión

1. **Transactional Outbox Pattern (`OutboxEventBus` / `OutboxProcessorJob`)**:
   - Todo evento de dominio (`ResenaCreada`, `UsuarioRegistrado`, `NotificacionGenerada`, etc.) se persiste en la misma transacción de base de datos que la entidad en una tabla dedicada `OutboxEvent`.
   - Un worker en segundo plano (`OutboxProcessorJob`) reclama lotes de eventos con bloqueo optimista/reclamo seguro, los despacha a sus manejadores asíncronos y registra el estado (`PROCESADO`, reintentos exponenciales con `backoff`, o `FALLIDO`).
   - Esto garantiza la semántica de **entrega al menos una vez (At-Least-Once Delivery)** sin comprometer la consistencia transaccional del negocio.

2. **Circuit Breaker (`CircuitBreaker.ts`)**:
   - Las llamadas a catálogos externos se encapsulan con un patrón Circuit Breaker de 3 estados: `CLOSED`, `OPEN`, `HALF_OPEN`.
   - Si una API externa supera el umbral de fallos consecutivos en una ventana de tiempo, el circuito se abre inmediatamente (`OPEN`), retornando respuestas en caché o fallos rápidos (`fail-fast`) sin golpear la red externa.
   - Tras un período de enfriamiento (`cooldown`), el circuito pasa a `HALF_OPEN` para probar el restablecimiento del servicio con tráfico controlado.

## Consecuencias

### Positivas
- **Cero pérdida de eventos**: La consistencia eventual es inmune a reinicios de servidores, fallos de red momentáneos o caídas del proceso.
- **Tolerancia a fallos de terceros**: La API de Nakama se mantiene rápida y receptiva para el usuario final aun si un proveedor externo de metadatos está caído.
- **Monitoreo claro**: El estado del outbox y de los breakers es auditable mediante logs estructurados (Pino) y métricas de salud.

### Negativas / Mitigaciones
- *Eventual consistency*: Las notificaciones y reacciones pueden tener una latencia de milisegundos en propagarse.
- *Idempotencia en consumidores*: Al garantizar entrega at-least-once, los consumidores deben ser idempotentes ante la posibilidad de recibir un evento duplicado tras un reintento.
