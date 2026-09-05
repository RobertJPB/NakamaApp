import { Request, Response } from 'express';
import { container } from '../../infrastructure/container';

export class RecomendacionController {
  obtenerRecomendaciones = async (req: Request, res: Response) => {
    try {
      const { usuarioId } = req.params;

      // 1. Obtener las reseñas del usuario para buscar sus animes favoritos
      const resenas = await container.resenaRepo.findByUsuario(usuarioId, 1, 100);
      
      // Filtrar los que tienen buena nota (>= 7)
      const animesTop = resenas.data.filter((r) => r.calificacion >= 7).map((r) => r.anime);

      if (animesTop.length === 0) {
        // Si no tiene reseñas, enviar populares genéricos
        const populares = await container.animeService.obtenerPopulares(1, 10);
        return res.json(populares);
      }

      // 2. Extraer géneros de sus animes top (requiere buscar en la DB o Kitsu)
      // Como no tenemos géneros en `anime` directamente en la respuesta (es una relación)
      // Podemos consultar la DB para ver los géneros
      const animesDB = await container.animeRepo.buscar({
        // Podríamos filtrar, o simplemente buscar los géneros que más le gustan si estuvieran mapeados
      }, 1);

      // Simplificación: Pediremos a Kitsu "similares" o populares
      // Si el servicio externo no tiene endpoint de recomendación directa, 
      // devolvemos animes populares que no haya visto.
      const populares = await container.animeService.obtenerPopulares(1, 40);
      
      // Filtrar los que ya ha visto o reseñado
      const vistosIds = new Set(resenas.data.map((r) => r.animeId));
      // También podríamos filtrar de sus listas (viendo, terminado)
      // Asumiendo un filtro rápido
      const recomendados = populares.filter((p) => !vistosIds.has(p.id) && !vistosIds.has(p.externalId));

      res.json(recomendados.slice(0, 10)); // Top 10 recomendaciones
    } catch (error) {
      console.error('[RecomendacionController] Error:', error);
      res.status(500).json({ error: 'Error al obtener recomendaciones' });
    }
  };
}
