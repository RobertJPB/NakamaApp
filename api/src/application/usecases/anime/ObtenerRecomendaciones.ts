import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { IAnimeExternalService } from '../../interfaces/IAnimeExternalService'

export class ObtenerRecomendaciones {
  constructor(
    private readonly resenaRepo: IResenaRepository,
    private readonly animeService: IAnimeExternalService
  ) {}

  async execute(usuarioId: string) {
    // 1. Obtener las reseñas del usuario para buscar sus animes favoritos
    const resenas = await this.resenaRepo.findByUsuario(usuarioId, 1, 100)

    // Filtrar los que tienen buena nota (>= 7)
    const animesTop = resenas.filter((r) => r.calificacion >= 7).map((r) => r.animeId)

    if (animesTop.length === 0) {
      // Si no tiene reseñas, enviar populares genéricos
      return this.animeService.obtenerPopulares(1, 10)
    }

    // Pedir populares y filtrar los que ya ha visto o reseñado
    const populares = await this.animeService.obtenerPopulares(1, 40)
    const vistosIds = new Set(resenas.map((r: { animeId: string }) => r.animeId))

    const recomendados = populares.filter(
      (p: { id?: string; externalId?: string }) =>
        !vistosIds.has(p.id ?? '') && !vistosIds.has(p.externalId ?? '')
    )

    return recomendados.slice(0, 10)
  }
}
