import { container } from '../container'
import { logger } from '../../config/logger'
import { env } from '../../config/env'

/**
 * Plan de Calentamiento de Caché en Arranque en Frío (Cold Start Warmup).
 *
 * Evita la avalancha de consultas (cache stampede / thundering herd)
 * tras un despliegue, reinicio de la instancia o flush de Redis.
 * Precalienta en memoria los recursos de mayor tráfico y mayor costo de cómputo:
 * 1. Ranking global de animes (JSON parseado en memoria)
 * 2. Catálogo de animes populares (enriquecido con calificaciones)
 * 3. Reseñas públicas recientes (consulta paginada pesada en PostgreSQL)
 */
export async function calentarCaches(): Promise<void> {
  if (env.DISABLE_CACHE) {
    logger.info(
      '[Warmup] Caché deshabilitada por configuración (DISABLE_CACHE=true), omitiendo precalentamiento'
    )
    return
  }

  const inicio = Date.now()
  logger.info('[Warmup] Iniciando precalentamiento de cachés críticas...')

  const tareas = [
    // 1. Ranking global (evita I/O de disco en la primera petición)
    (async () => {
      try {
        await container.obtenerRanking.execute({ tipo: 'global', limit: 50 })
        logger.debug('[Warmup] ✅ Ranking global precalentado')
      } catch (err) {
        logger.warn({ err }, '[Warmup] Fallo menor al calentar ranking global')
      }
    })(),

    // 2. Animes populares
    (async () => {
      try {
        await container.obtenerAnimesPopulares.execute(1, 22)
        logger.debug('[Warmup] ✅ Animes populares precalentados')
      } catch (err) {
        logger.warn({ err }, '[Warmup] Fallo menor al calentar animes populares')
      }
    })(),

    // 3. Reseñas públicas recientes (amortigua el p95 inicial de la base de datos)
    (async () => {
      try {
        await container.obtenerResenasRecientes.execute(20)
        logger.debug('[Warmup] ✅ Reseñas recientes precalentadas')
      } catch (err) {
        logger.warn({ err }, '[Warmup] Fallo menor al calentar reseñas recientes')
      }
    })(),
  ]

  await Promise.allSettled(tareas)
  const duracion = Date.now() - inicio
  logger.info(
    { duracionMs: duracion },
    `[Warmup] Precalentamiento de caché completado en ${duracion}ms`
  )
}
