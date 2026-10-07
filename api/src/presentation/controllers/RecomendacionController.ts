import { logger } from '../../utils/logger'
import { Request, Response } from 'express'
import { IResenaRepository } from '../../domain/repositories/IResenaRepository'
import { IAnimeExternalService } from '../../application/interfaces/IAnimeExternalService'
export class RecomendacionController {
  constructor(
    private resenaDataService: IResenaRepository,
    private animeService: IAnimeExternalService
  ) {}

  obtenerRecomendaciones = async (req: Request, res: Response) => {
    try {
      const { usuarioId } = req.params

      // 1. Obtener las reseñas del usuario para buscar sus animes favoritos
      const resenas = await this.resenaDataService.findByUsuario(usuarioId, 1, 100)

      // Filtrar los que tienen buena nota (>= 7)
      const animesTop = resenas
        .filter((r) => r.calificacion >= 7)
        .map((r) => (r as unknown as { anime: any }).anime)

      if (animesTop.length === 0) {
        // Si no tiene reseñas, enviar populares genéricos
        const populares = await this.animeService.obtenerPopulares(1, 10)
        return res.json(populares)
      }

      // Simplificación: Pediremos a Kitsu "similares" o populares
      // Si el servicio externo no tiene endpoint de recomendación directa,
      // devolvemos animes populares que no haya visto.
      const populares = await this.animeService.obtenerPopulares(1, 40)

      // Filtrar los que ya ha visto o reseñado
      const vistosIds = new Set(resenas.map((r: { animeId: string }) => r.animeId))
      // También podríamos filtrar de sus listas (viendo, terminado)
      // Asumiendo un filtro rápido
      const recomendados = populares.filter(
        (p: { id?: string; externalId?: string }) =>
          !vistosIds.has(p.id ?? '') && !vistosIds.has(p.externalId ?? '')
      )

      res.json(recomendados.slice(0, 10)) // Top 10 recomendaciones
    } catch (error) {
      logger.error({ err: error }, '[RecomendacionController] Error:')
      res.status(500).json({ error: 'Error al obtener recomendaciones' })
    }
  }
}
