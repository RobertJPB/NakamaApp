# ADR 0002: Modelado de Dominio Rico (Rich Domain Entities) y Value Objects frente al Modelo Anémico

## Estado
Aceptado

## Fecha
2026-10-19

## Contexto
En las primeras iteraciones del proyecto, la mayoría de los modelos de datos en `api/src/domain/entities/` actuaban como interfaces anémicas (estructuras de datos planas sin comportamiento). Las reglas de negocio, validaciones de ciclo de vida (ej. si una suscripción está activa, si un reporte puede cerrarse, si un usuario superó el límite de colecciones permitidas) estaban dispersas entre casos de uso, controladores o servicios de infraestructura.

Esto acarreaba varios problemas:
1. **Modelo de Dominio Anémico**: El conocimiento del negocio estaba fragmentado en la capa de aplicación.
2. **Duplicación de reglas y riesgo de inconsistencia**: Múltiples casos de uso debían repetir las mismas verificaciones de estado o fechas de expiración.
3. **Validaciones primitivas dispersas**: Validaciones de URLs o longitud de textos se realizaban con condicionales ad-hoc o expresiones regulares duplicadas en lugar de objetos con significado de dominio.

## Decisión
Migrar y consolidar toda la lógica intrínseca del negocio dentro de **Entidades de Dominio Ricas (Rich Domain Entities)** y **Value Objects inmutables**:

1. **Entidades con Comportamiento y Ciclo de Vida**:
   - `SuscripcionEntity`: Gestiona transiciones de estado (`activar`, `cancelar`, `renovar`), cálculo de fechas de período, períodos de gracia y verificación de privilegios (`tieneAccesoPremium`).
   - `ReporteEntity`: Protege el ciclo de vida de moderación (`resolver`, `rechazar`), garantiza la inmutabilidad de reportes ya cerrados y valida permisos de rol administrativo.
   - `ColeccionEntity`: Aplica límites de colecciones para usuarios free (máximo 10), visibilidad pública/privada, protecciones de colecciones editoriales y mutación controlada de contadores de animes.
   - `ResenaEntity`: Valida longitud mínima/máxima de contenido, calificaciones en rangos permitidos (1-10) y reglas de edición temporal.
   - `UsuarioLogros` y `UsuarioEntity`: Encapsulan el cálculo de hitos, experiencia (XP) y roles del usuario.

2. **Value Objects**:
   - `Url`: Garantiza formato válido (HTTP/HTTPS), sanea espacios y bloquea esquemas inseguros (`javascript:`, `data:`).
   - `ContenidoTexto` (y sus subtipos `ContenidoResena`, `ContenidoPublicacion`, `Bio`): Encapsulan restricciones semánticas de longitud, limpieza de caracteres nulos y trim automático.

3. **Jerarquía de Excepciones de Dominio**:
   - Todas las invariantes violadas lanzan instancias de `DomainError` o sus subtipos (`ResourceNotFoundError`, `UnauthorizedDomainError`, `ConflictDomainError`, `ValidationDomainError`), desacoplando el dominio de los códigos de estado HTTP (los cuales son resueltos en el middleware de error de la capa de presentación).

## Consecuencias

### Positivas
- **Alta testabilidad aislada**: Las entidades y value objects se prueban exhaustivamente mediante tests unitarios en milisegundos (Vitest), sin necesidad de levantar mocks de Prisma ni bases de datos.
- **Invariantes garantizadas**: Es imposible instanciar o transicionar una entidad a un estado inválido según las reglas del negocio.
- **Auto-documentación del dominio**: El código de las entidades refleja claramente el vocabulario y las reglas del negocio de Nakama.

### Negativas / Mitigaciones
- *Esfuerzo de mapeo*: Se requiere una función o método de hidratación (`fromPrisma`, `toPersistence`) al recuperar y guardar entidades a través de los repositorios.
