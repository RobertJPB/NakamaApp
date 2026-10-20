import { z } from 'zod'
import { ILogger, NoopLogger } from '../../ports/ILogger'
import { IAnimeRepository } from '../../../domain/repositories/IAnimeRepository'
import { ICircuitBreaker } from '../../../domain/resilience/ICircuitBreaker'

const JikanAnimeItemSchema = z
  .object({
    mal_id: z.number(),
    title: z.string().optional(),
    title_english: z.string().nullable().optional(),
    title_japanese: z.string().nullable().optional(),
    images: z
      .object({
        webp: z.object({ large_image_url: z.string().nullable().optional() }).optional(),
        jpg: z.object({ large_image_url: z.string().nullable().optional() }).optional(),
      })
      .optional(),
    synopsis: z.string().nullable().optional(),
    status: z.string().nullable().optional(),
    episodes: z.number().nullable().optional(),
    duration: z.string().nullable().optional(),
    season: z.string().nullable().optional(),
    year: z.number().nullable().optional(),
    type: z.string().nullable().optional(),
    studios: z.array(z.object({ name: z.string() })).optional(),
  })
  .passthrough()

const JikanResponseSchema = z
  .object({
    data: z.array(JikanAnimeItemSchema),
    pagination: z.object({ has_next_page: z.boolean().optional() }).optional(),
  })
  .passthrough()

export class JikanSyncService {
  private readonly logger: ILogger

  constructor(
    private animeRepo?: IAnimeRepository,
    logger?: ILogger,
    private circuitBreaker?: ICircuitBreaker
  ) {
    this.logger = logger || new NoopLogger()
  }

  /**
   * Sincroniza los animes actualmente en emisión (Temporada Actual) desde Jikan API.
   */
  async syncTemporadaActual(
    repo?: IAnimeRepository
  ): Promise<{ agregados: number; actualizados: number }> {
    const activeRepo = repo || this.animeRepo
    if (!activeRepo) {
      throw new Error('[JikanSyncService] IAnimeRepository de datos no provisto')
    }
    this.logger.info('[JikanSyncService] Iniciando sincronización de temporada actual...')

    let page = 1
    let hasNextPage = true
    let agregados = 0
    let actualizados = 0

    try {
      while (hasNextPage) {
        // Pausar 1 segundo entre peticiones para respetar rate limit de Jikan (3 requests / seg)
        await new Promise((r) => setTimeout(r, 1000))

        this.logger.info(`[JikanSyncService] Fetching página ${page}...`)
        const fetchPage = async () => {
          const r = await fetch(`https://api.jikan.moe/v4/seasons/now?page=${page}`)
          if (!r.ok) {
            throw new Error(`Jikan API Error: ${r.status} ${r.statusText}`)
          }
          return r
        }
        const res = this.circuitBreaker
          ? await this.circuitBreaker.execute(fetchPage)
          : await fetchPage()

        const json = await res.json()
        const parsed = JikanResponseSchema.safeParse(json)
        if (!parsed.success) {
          this.logger.warn(`Zod parse error in JikanResponseSchema`)
          return { agregados: 0, actualizados: 0 }
        }
        const data = parsed.data
        const animes = data.data || []
        const pagination = data.pagination

        for (const item of animes) {
          const externalId = item.mal_id.toString()

          // Formatear datos
          const titulo = item.title_english || item.title
          const tituloJapones = item.title_japanese || ''
          const imagenUrl =
            item.images?.webp?.large_image_url || item.images?.jpg?.large_image_url || null
          const sinopsis = item.synopsis || null
          const estadoEmision = item.status || 'Currently Airing'
          const episodios = item.episodes || null
          const temporada = item.season || null
          const anio = item.year || null
          const tipo = item.type || 'TV'
          const estudio = item.studios?.[0]?.name || null

          const { operacion } = await activeRepo.upsertFromJikan(externalId, {
            titulo,
            tituloJapones,
            imagenUrl: imagenUrl || undefined,
            sinopsis: sinopsis || undefined,
            estadoEmision,
            episodios: episodios ?? undefined,
            duracionMin: item.duration ? parseInt(item.duration) || undefined : undefined,
            temporada: temporada || undefined,
            anio: anio ?? undefined,
            tipo,
            estudio: estudio || undefined,
          })
          if (operacion === 'agregado') agregados++
          if (operacion === 'actualizado') actualizados++
        }

        hasNextPage = pagination?.has_next_page || false
        page++
      }

      this.logger.info(
        `[JikanSyncService] Sincronización completada. Agregados: ${agregados}, Actualizados: ${actualizados}`
      )
      return { agregados, actualizados }
    } catch (error) {
      this.logger.error(
        { err: error },
        '[JikanSyncService] Error crítico durante la sincronización:'
      )
      throw error
    }
  }
}
