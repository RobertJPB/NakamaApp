import { Request, Response, NextFunction } from 'express'
import { container } from '../../infrastructure/container'
import { prisma } from '../../infrastructure/database/prisma/client'

export class MangaController {
  buscar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { busqueda, page = 1 } = req.query
      if (busqueda) {
        const resultado = await container.animeService.buscarMangas(
          busqueda as string,
          Number(page)
        )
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
      const resultado = await container.animeService.obtenerDetalleManga(String(externalId))
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }
}
