import { Request, Response, NextFunction } from 'express'
import { IAnimeExternalService } from '../../application/interfaces/IAnimeExternalService'
import { sinImagenesDeRelleno } from '../../application/services/imagenPersonaje'
export class MangaController {
  constructor(private animeService: IAnimeExternalService) {}

  buscar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { busqueda, page = 1 } = req.query
      if (busqueda) {
        const resultado = await this.animeService.buscarMangas(busqueda as string, Number(page))
        return res.json(resultado)
      }
      return res.json({ mangas: [] })
    } catch (err) {
      next(err)
    }
  }

  detalle = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { externalId } = req.params
      const resultado = await this.animeService.obtenerDetalleManga(String(externalId))
      res.json(
        resultado && Array.isArray(resultado.personajes)
          ? { ...resultado, personajes: sinImagenesDeRelleno(resultado.personajes) }
          : resultado
      )
    } catch (err) {
      next(err)
    }
  }
}
